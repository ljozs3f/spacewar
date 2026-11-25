/// <reference types="vitest/config" />
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import { GAME_TITLE } from './src/config/title.ts';

const PUBLIC_ASSETS_DIR = path.resolve(import.meta.dirname, 'public/assets');
const VIRTUAL_ID = 'virtual:available-assets';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;
const IMAGE_FILE = /\.(png|jpe?g|webp)$/i;

/**
 * Exposes the list of processed images in `public/assets/` as a virtual module, so the preloader only
 * requests files that exist (no 404s) and falls back to code placeholders for the rest.
 * Each entry carries the file's mtime, used as a cache-busting query string.
 */
function availableAssetsPlugin(): Plugin {
  const listAssets = (): Record<string, number> => {
    if (!existsSync(PUBLIC_ASSETS_DIR)) return {};
    const files: Record<string, number> = {};
    for (const file of readdirSync(PUBLIC_ASSETS_DIR)) {
      if (!IMAGE_FILE.test(file)) continue;
      files[file] = Math.round(statSync(path.join(PUBLIC_ASSETS_DIR, file)).mtimeMs);
    }
    return files;
  };

  const reload = (server: ViteDevServer, file: string): void => {
    if (!path.resolve(file).startsWith(PUBLIC_ASSETS_DIR)) return;
    const graph = server.environments.client.moduleGraph;
    const mod = graph.getModuleById(RESOLVED_VIRTUAL_ID);
    if (mod) graph.invalidateModule(mod);
    server.ws.send({ type: 'full-reload' });
  };

  return {
    name: 'space-war:available-assets',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return undefined;
      return `export default ${JSON.stringify(listAssets())};`;
    },
    configureServer(server) {
      server.watcher.add(PUBLIC_ASSETS_DIR);
      for (const event of ['add', 'change', 'unlink'] as const) {
        server.watcher.on(event, (file: string) => reload(server, file));
      }
    },
  };
}

/** Injects the game title from `src/config/title.ts` into index.html. */
function titlePlugin(): Plugin {
  return {
    name: 'space-war:title',
    transformIndexHtml(html) {
      return html.replace('%GAME_TITLE%', GAME_TITLE);
    },
  };
}

const usePolling = process.env.VITE_USE_POLLING === 'true';

export default defineConfig({
  plugins: [availableAssetsPlugin(), titlePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    watch: usePolling ? { usePolling: true, interval: 300 } : {},
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    // Keep Vite's hashed bundles apart from the processed images in public/assets/.
    assetsDir: 'bundle',
    // Phaser alone is larger than Vite's default warning threshold.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
