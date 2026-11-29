import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import pkg from './package.json' with { type: 'json' };

// Resolve version: 1. VITE_APP_VERSION, 2. package.json, 3. Git Tag, 4. fallback
let resolvedVersion = (process.env.VITE_APP_VERSION || '').replace(/^v/, '');
if (!resolvedVersion && pkg.version) {
  resolvedVersion = pkg.version.replace(/^v/, '');
}
if (!resolvedVersion) {
  try {
    const gitTag = execSync('git describe --tags --abbrev=0', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (gitTag) {
      resolvedVersion = gitTag.replace(/^v/, '');
    }
  } catch {
    // fallback
  }
}
if (!resolvedVersion) {
  resolvedVersion = '1.0.0';
}

// Resolve commit hash
let commitHash = process.env.VITE_COMMIT_SHA || process.env.GITHUB_SHA || '';
if (!commitHash) {
  try {
    commitHash = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    commitHash = 'dev';
  }
} else {
  commitHash = commitHash.substring(0, 7);
}

const buildTime = new Date().toISOString();
const versionData = {
  version: resolvedVersion,
  commit: commitHash,
  buildTime,
};

function versionPlugin(): Plugin {
  return {
    name: 'vite-plugin-version-generator',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.startsWith('/version.json')) {
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(versionData));
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(versionData, null, 2),
      });
    },
  };
}

// Generates 404.html and .nojekyll for GitHub Pages SPA routing and deep links
function spaFallbackPlugin(): Plugin {
  return {
    name: 'vite-plugin-spa-fallback',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const indexFile = path.resolve(distDir, 'index.html');
      const fallbackFile = path.resolve(distDir, '404.html');
      const noJekyllFile = path.resolve(distDir, '.nojekyll');
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, fallbackFile);
      }
      fs.writeFileSync(noJekyllFile, '');
    },
  };
}

// Resolve base path:
// 1. If VITE_BASE_PATH is provided (e.g. from GitHub Actions configure-pages):
//    - For GitHub Pages subpath: "/<repo>" -> "/<repo>/"
//    - For custom domain: "" -> "/"
// 2. Defaults to "/" when VITE_BASE_PATH is unset
const resolveBasePath = () => {
  if (process.env.VITE_BASE_PATH !== undefined) {
    const raw = process.env.VITE_BASE_PATH.trim();
    if (!raw || raw === '/') return '/';
    return raw.endsWith('/') ? raw : `${raw}/`;
  }
  return '/';
};

// https://vite.dev/config/
export default defineConfig({
  base: resolveBasePath(),
  define: {
    __APP_VERSION__: JSON.stringify(resolvedVersion),
    __COMMIT_HASH__: JSON.stringify(commitHash),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  plugins: [
    react(),
    versionPlugin(),
    spaFallbackPlugin(),
    visualizer({ filename: 'bundle-stats.html' }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    sourcemap: false,
    cssCodeSplit: true,
    rolldownOptions: {
      output: {
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 50,
            },
            {
              name: "vendor-prosemirror",
              test: /node_modules[\\/]prosemirror-/,
              priority: 45,
            },
            {
              name: "vendor-mui",
              test: /node_modules[\\/](@mui[\\/]material|@emotion)[\\/]/,
              priority: 40,
            },
            {
              name: "vendor-tiptap",
              test: /node_modules[\\/](@tiptap|tippy\.js)[\\/]/,
              priority: 35,
            },
            {
              name: "vendor-mui-charts",
              test: /node_modules[\\/]@mui[\\/]x-charts[\\/]/,
              priority: 30,
            },
            {
              name: "vendor-mui-icons",
              test: /node_modules[\\/]@mui[\\/]icons-material[\\/]/,
              priority: 25,
            },
          ],
        },
      },
    },
  },
});
