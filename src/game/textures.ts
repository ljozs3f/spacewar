import type Phaser from 'phaser';
import { ASSETS, type AssetDef, type AssetKey } from '../config/assets';
import { Rng } from '../logic/rng';

/** Keys of textures that are always drawn in code (never loaded from files). */
export const FX = {
  bulletPlayer: 'fx_bullet_player',
  bulletEnemy: 'fx_bullet_enemy',
  spark: 'fx_spark',
  glow: 'fx_glow',
  ring: 'fx_ring',
  shield: 'fx_shield',
  starsFar: 'fx_stars_far',
  starsMid: 'fx_stars_mid',
  starsNear: 'fx_stars_near',
} as const;

type Ctx = CanvasRenderingContext2D;
type Drawer = (ctx: Ctx, w: number, h: number) => void;

function canvasTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: Drawer): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, w, h);
  if (!texture) return;
  draw(texture.getContext(), w, h);
  texture.refresh();
}

function polygon(ctx: Ctx, points: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function radial(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  stops: readonly [number, string][],
): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function linear(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly [number, string][],
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** Draws in a unit space scaled to the texture, so placeholders follow the configured target sizes. */
function scaled(size: number, draw: (ctx: Ctx) => void): Drawer {
  return (ctx, w, h) => {
    const s = Math.min(w, h) / size;
    ctx.save();
    ctx.translate((w - size * s) / 2, (h - size * s) / 2);
    ctx.scale(s, s);
    draw(ctx);
    ctx.restore();
  };
}

const PLACEHOLDERS: Partial<Record<AssetKey, Drawer>> = {
  // Ship pointing up.
  player: scaled(64, (ctx) => {
    ctx.fillStyle = radial(ctx, 32, 58, 12, [
      [0, 'rgba(255,220,120,0.9)'],
      [1, 'rgba(255,120,40,0)'],
    ]);
    ctx.fillRect(18, 46, 28, 18);
    polygon(ctx, [
      [32, 3],
      [40, 22],
      [43, 36],
      [60, 48],
      [60, 55],
      [42, 52],
      [38, 58],
      [26, 58],
      [22, 52],
      [4, 55],
      [4, 48],
      [21, 36],
      [24, 22],
    ]);
    ctx.fillStyle = linear(ctx, 0, 0, 64, 0, [
      [0, '#1f6fa8'],
      [0.5, '#8fe6ff'],
      [1, '#1f6fa8'],
    ]);
    ctx.fill();
    ctx.strokeStyle = '#e6fbff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = radial(ctx, 32, 26, 7, [
      [0, '#ffffff'],
      [1, '#2a9fd6'],
    ]);
    ctx.beginPath();
    ctx.ellipse(32, 27, 4.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a3d';
    ctx.fillRect(9, 44, 3, 8);
    ctx.fillRect(52, 44, 3, 8);
  }),
  // Small insect-like drone pointing down.
  enemy_drone: scaled(48, (ctx) => {
    ctx.fillStyle = 'rgba(120,255,140,0.35)';
    ctx.beginPath();
    ctx.ellipse(11, 20, 10, 15, -0.5, 0, Math.PI * 2);
    ctx.ellipse(37, 20, 10, 15, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b6ffbf';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = radial(ctx, 24, 20, 16, [
      [0, '#d8ffd0'],
      [0.5, '#4fd65a'],
      [1, '#1c6b2a'],
    ]);
    ctx.beginPath();
    ctx.ellipse(24, 23, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b3b';
    ctx.beginPath();
    ctx.arc(19, 32, 3, 0, Math.PI * 2);
    ctx.arc(29, 32, 3, 0, Math.PI * 2);
    ctx.fill();
  }),
  // Arrow-shaped fighter pointing down.
  enemy_fighter: scaled(48, (ctx) => {
    polygon(ctx, [
      [24, 46],
      [30, 30],
      [46, 14],
      [44, 6],
      [30, 12],
      [24, 2],
      [18, 12],
      [4, 6],
      [2, 14],
      [18, 30],
    ]);
    ctx.fillStyle = linear(ctx, 0, 0, 0, 48, [
      [0, '#7a1d12'],
      [0.6, '#ff6a3d'],
      [1, '#ffd0a8'],
    ]);
    ctx.fill();
    ctx.strokeStyle = '#ffd7c2';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.ellipse(24, 24, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }),
  // Bulky armoured ship pointing down.
  enemy_heavy: scaled(56, (ctx) => {
    polygon(ctx, [
      [28, 54],
      [40, 44],
      [54, 30],
      [52, 12],
      [40, 4],
      [16, 4],
      [4, 12],
      [2, 30],
      [16, 44],
    ]);
    ctx.fillStyle = linear(ctx, 0, 0, 56, 0, [
      [0, '#3b1670'],
      [0.5, '#b07dff'],
      [1, '#3b1670'],
    ]);
    ctx.fill();
    ctx.strokeStyle = '#e2ccff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5a2aa0';
    ctx.fillRect(8, 16, 10, 16);
    ctx.fillRect(38, 16, 10, 16);
    ctx.fillStyle = radial(ctx, 28, 30, 10, [
      [0, '#fff3b0'],
      [0.6, '#ffb52e'],
      [1, '#a0520a'],
    ]);
    ctx.beginPath();
    ctx.arc(28, 30, 8, 0, Math.PI * 2);
    ctx.fill();
  }),
  // Large carrier pointing down.
  boss_1: scaled(256, (ctx) => {
    polygon(ctx, [
      [128, 236],
      [168, 200],
      [236, 176],
      [250, 120],
      [214, 52],
      [160, 24],
      [96, 24],
      [42, 52],
      [6, 120],
      [20, 176],
      [88, 200],
    ]);
    ctx.fillStyle = linear(ctx, 0, 0, 0, 256, [
      [0, '#2a0f3a'],
      [0.5, '#8c2a7a'],
      [1, '#ff6fd0'],
    ]);
    ctx.fill();
    ctx.strokeStyle = '#ffc2ee';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Side pods.
    for (const x of [52, 204]) {
      ctx.fillStyle = linear(ctx, x - 22, 0, x + 22, 0, [
        [0, '#3a1250'],
        [0.5, '#d45bb8'],
        [1, '#3a1250'],
      ]);
      ctx.beginPath();
      ctx.ellipse(x, 130, 22, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe36b';
      ctx.beginPath();
      ctx.arc(x, 162, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Core.
    ctx.fillStyle = radial(ctx, 128, 110, 44, [
      [0, '#ffffff'],
      [0.3, '#ff5a5a'],
      [1, '#5a0a1a'],
    ]);
    ctx.beginPath();
    ctx.arc(128, 110, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd0d0';
    ctx.stroke();
    ctx.fillStyle = '#ffe36b';
    ctx.beginPath();
    ctx.arc(128, 206, 8, 0, Math.PI * 2);
    ctx.fill();
  }),
  // Drawn in light tones: the game tints it with the offered weapon's colour.
  powerup_weapon: scaled(32, (ctx) => {
    ctx.fillStyle = radial(ctx, 13, 11, 18, [
      [0, '#ffffff'],
      [1, '#9a9a9a'],
    ]);
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#202020';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W', 16, 17);
  }),
  powerup_shield: scaled(32, (ctx) => {
    ctx.fillStyle = radial(ctx, 13, 11, 18, [
      [0, '#d6fbff'],
      [1, '#1886c8'],
    ]);
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e6fdff';
    ctx.lineWidth = 2;
    ctx.stroke();
    polygon(ctx, [
      [16, 7],
      [24, 10],
      [23, 18],
      [16, 25],
      [9, 18],
      [8, 10],
    ]);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }),
  powerup_life: scaled(32, (ctx) => {
    ctx.fillStyle = radial(ctx, 13, 11, 18, [
      [0, '#ffd6e2'],
      [1, '#c81e52'],
    ]);
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe6ee';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.bezierCurveTo(4, 16, 9, 6, 16, 12);
    ctx.bezierCurveTo(23, 6, 28, 16, 16, 24);
    ctx.fill();
  }),
  // Dark nebula background.
  bg_space: (ctx, w, h) => {
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [
      [0, '#05040f'],
      [0.6, '#0b0a24'],
      [1, '#120a1e'],
    ]);
    ctx.fillRect(0, 0, w, h);
    const rng = new Rng(20261125);
    const colors = ['80,40,160', '30,80,170', '150,40,120', '30,120,150'];
    for (let i = 0; i < 9; i++) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const r = rng.range(120, 320);
      ctx.fillStyle = radial(ctx, x, y, r, [
        [0, `rgba(${rng.pick(colors)},${rng.range(0.12, 0.25).toFixed(2)})`],
        [1, 'rgba(0,0,0,0)'],
      ]);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rng.range(0.1, 0.5).toFixed(2)})`;
      ctx.fillRect(rng.range(0, w), rng.range(0, h), 1, 1);
    }
  },
};

function genericPlaceholder(label: string): Drawer {
  return (ctx, w, h) => {
    ctx.fillStyle = '#ff00aa';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000000';
    ctx.font = `${Math.max(8, Math.floor(h / 5))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);
  };
}

/**
 * Draws a placeholder for every manifest image that was not loaded, with the same key and size.
 * The logo is skipped: without `logo.png` the menu renders the title as text.
 * Returns the keys that got a placeholder.
 */
export function createPlaceholders(scene: Phaser.Scene): string[] {
  const created: string[] = [];
  for (const asset of ASSETS as readonly AssetDef[]) {
    if (asset.key === 'logo' || scene.textures.exists(asset.key)) continue;
    const drawer = PLACEHOLDERS[asset.key as AssetKey] ?? genericPlaceholder(asset.key);
    canvasTexture(scene, asset.key, asset.width, asset.height, drawer);
    created.push(asset.key);
  }
  return created;
}

function starTile(
  rng: Rng,
  count: number,
  minSize: number,
  maxSize: number,
  alpha: [number, number],
): Drawer {
  return (ctx, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const size = rng.range(minSize, maxSize);
      const a = rng.range(alpha[0], alpha[1]);
      const tint = rng.pick(['255,255,255', '200,220,255', '255,240,210', '210,200,255']);
      if (size > 1.6) {
        ctx.fillStyle = radial(ctx, x, y, size * 2, [
          [0, `rgba(${tint},${a})`],
          [1, `rgba(${tint},0)`],
        ]);
        ctx.fillRect(x - size * 2, y - size * 2, size * 4, size * 4);
      }
      ctx.fillStyle = `rgba(${tint},${Math.min(1, a + 0.2)})`;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  };
}

/** Code-drawn textures: bullets, particles, shield bubble and starfield layers. */
export function createFxTextures(scene: Phaser.Scene): void {
  // Light tones so tints show the weapon colour.
  canvasTexture(scene, FX.bulletPlayer, 8, 22, (ctx, w, h) => {
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [
      [0, 'rgba(255,255,255,1)'],
      [0.6, 'rgba(230,240,255,0.9)'],
      [1, 'rgba(200,220,255,0)'],
    ]);
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  canvasTexture(scene, FX.bulletEnemy, 14, 14, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
      [0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(255,255,255,1)'],
      [0.55, 'rgba(255,255,255,0.7)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });
  canvasTexture(scene, FX.spark, 8, 8, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
      [0, 'rgba(255,255,255,1)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });
  canvasTexture(scene, FX.glow, 64, 64, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
      [0, 'rgba(255,255,255,0.9)'],
      [0.4, 'rgba(255,255,255,0.35)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
  });
  canvasTexture(scene, FX.ring, 64, 64, (ctx, w, h) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 3, 0, Math.PI * 2);
    ctx.stroke();
  });
  canvasTexture(scene, FX.shield, 96, 96, (ctx, w, h) => {
    ctx.fillStyle = radial(ctx, w / 2, h / 2, w / 2, [
      [0, 'rgba(120,230,255,0)'],
      [0.7, 'rgba(120,230,255,0.12)'],
      [0.92, 'rgba(170,245,255,0.65)'],
      [1, 'rgba(170,245,255,0)'],
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(w * 0.36, h * 0.3, w * 0.12, h * 0.06, -0.6, 0, Math.PI * 2);
    ctx.fill();
  });

  const rng = new Rng(7);
  canvasTexture(scene, FX.starsFar, 512, 512, starTile(rng, 160, 0.8, 1.4, [0.25, 0.55]));
  canvasTexture(scene, FX.starsMid, 512, 512, starTile(rng, 60, 1.2, 2, [0.4, 0.75]));
  canvasTexture(scene, FX.starsNear, 512, 512, starTile(rng, 18, 1.8, 2.8, [0.6, 0.95]));
}

/** Scales an image to its manifest size (handles unprocessed or oversized files gracefully). */
export function fitToAsset(image: Phaser.GameObjects.Image, asset: AssetDef): Phaser.GameObjects.Image {
  const frameW = image.frame.realWidth || asset.width;
  const frameH = image.frame.realHeight || asset.height;
  if (asset.fit === 'cover') {
    return image.setScale(Math.max(asset.width / frameW, asset.height / frameH));
  }
  return image.setScale(Math.min(asset.width / frameW, asset.height / frameH));
}
