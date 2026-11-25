/**
 * Asset pipeline: turns raw images from assets-src/ into game-ready images in public/assets/.
 *
 *   node scripts/process-assets.ts           process every asset in the manifest
 *   node scripts/process-assets.ts --clean   also delete outputs whose source image is gone
 *
 * Sprites: remove the #FF00FF background (with soft edges and pink fringe cleanup), trim empty borders,
 * scale to fit the target size keeping the aspect ratio, center on a transparent canvas.
 * Backgrounds (fit "cover"): only resized and cropped, never keyed.
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ASSETS, CHROMA_KEY, outputFileName, type AssetDef } from '../src/config/assets.ts';
import { alphaBounds, chromaKey, type RawImage } from './image.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'assets-src');
const OUT_DIR = path.join(ROOT, 'public', 'assets');
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

async function processBackground(asset: AssetDef, src: string, out: string): Promise<void> {
  let pipeline = sharp(src).resize(asset.width, asset.height, { fit: 'cover', position: 'centre' });
  pipeline =
    asset.format === 'jpg'
      ? pipeline.flatten({ background: '#000000' }).jpeg({ quality: 88, mozjpeg: true })
      : pipeline.png({ compressionLevel: 9 });
  await pipeline.toFile(out);
}

async function processSprite(asset: AssetDef, src: string, out: string): Promise<string> {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const img: RawImage = { data, width: info.width, height: info.height };
  if (asset.chromaKey) chromaKey(img, CHROMA_KEY);

  const bounds = alphaBounds(img, CHROMA_KEY.trimAlphaThreshold);
  if (!bounds) throw new Error('image is empty after background removal');

  const trimmed = sharp(img.data, { raw: { width: img.width, height: img.height, channels: 4 } }).extract(
    bounds,
  );
  const resized = trimmed.resize(asset.width, asset.height, {
    fit: asset.fit === 'inside' ? 'inside' : 'contain',
    background: TRANSPARENT,
    kernel: 'lanczos3',
  });
  const result = await resized.png({ compressionLevel: 9 }).toFile(out);
  return `${bounds.width}x${bounds.height} trimmed -> ${result.width}x${result.height}`;
}

async function main(): Promise<void> {
  const clean = process.argv.includes('--clean');
  mkdirSync(OUT_DIR, { recursive: true });
  if (!existsSync(SRC_DIR)) mkdirSync(SRC_DIR, { recursive: true });

  let processed = 0;
  let missing = 0;
  let failed = 0;
  const expectedOutputs = new Set<string>();

  for (const asset of ASSETS as readonly AssetDef[]) {
    const src = path.join(SRC_DIR, asset.file);
    const outName = outputFileName(asset);
    const out = path.join(OUT_DIR, outName);
    const label = asset.key.padEnd(16);

    if (!existsSync(src)) {
      missing++;
      const keep = existsSync(out) && !clean;
      const note = keep ? 'keeping existing output' : 'the game draws a placeholder';
      console.info(`  -  ${label} assets-src/${asset.file} not found (${note})`);
      if (keep) expectedOutputs.add(outName);
      continue;
    }
    expectedOutputs.add(outName);

    try {
      if (asset.fit === 'cover') {
        await processBackground(asset, src, out);
        console.info(`  ok ${label} -> public/assets/${outName} (${asset.width}x${asset.height}, cover)`);
      } else {
        const detail = await processSprite(asset, src, out);
        const keyed = asset.chromaKey ? 'keyed, ' : '';
        console.info(`  ok ${label} -> public/assets/${outName} (${keyed}${detail})`);
      }
      processed++;
    } catch (error) {
      failed++;
      console.error(`  !! ${label} ${asset.file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (clean) {
    for (const file of readdirSync(OUT_DIR)) {
      if (file.startsWith('.') || expectedOutputs.has(file)) continue;
      rmSync(path.join(OUT_DIR, file));
      console.info(`  rm public/assets/${file} (no source image)`);
    }
  }

  console.info(`\nAssets: ${processed} processed, ${missing} missing, ${failed} failed.`);
  if (failed > 0) process.exitCode = 1;
}

await main();
