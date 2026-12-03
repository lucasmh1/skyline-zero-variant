import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import {createServer as createViteServer} from 'vite';
import {AUDIO_ASSET_MANIFEST} from './scripts/audio-manifest.ts';
import {generateAssetWithGemini} from './scripts/generate-audio-assets.ts';
import {TEXTURE_ASSET_MANIFEST} from './scripts/texture-manifest.ts';
import {generateTextureWithGemini} from './scripts/generate-textures.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_AUDIO_DIR = path.join(__dirname, 'public', 'audio');
const PUBLIC_TEXTURES_DIR = path.join(__dirname, 'public', 'textures');

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Live release manifest endpoint for startup update checks (always uncached)
  app.get('/api/version', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const versionPath = path.join(__dirname, 'public', 'version.json');
    try {
      const raw = fs.readFileSync(versionPath, 'utf-8');
      res.type('application/json').send(raw);
    } catch {
      res.json({
        version: '2.5.0',
        buildDate: '2026.12.02',
        title: 'Airshow Spectacle & Precision Detail',
        sizeLabel: '21.6 MB',
        highlights: [
          'Selectable colored wingtip Airshow Smoke Trails, 8 Aero-Boost Slipstream Rings & Fireworks salvos',
          'True edge-to-edge fullscreen intro & reward videos with Samsung Galaxy S23 display-cutout support',
          'Chiseled precision refresh wash, realistic hydro-bubbles & Aurelia Stadium no-landing penalty buzzer',
        ],
      });
    }
  });

  // Status of generated offline audio assets in /public/audio
  app.get('/api/audio/status', (_req, res) => {
    const assets = AUDIO_ASSET_MANIFEST.map((spec) => {
      const fullPath = path.join(PUBLIC_AUDIO_DIR, spec.filename);
      const exists = fs.existsSync(fullPath);
      const bytes = exists ? fs.statSync(fullPath).size : 0;
      return {
        id: spec.id,
        filename: spec.filename,
        category: spec.category,
        label: spec.label,
        exists: exists && bytes > 2048,
        bytes,
      };
    });
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      assets,
    });
  });

  // Server-side Gemini Lyria generator route (saves MP3s directly to /public/audio)
  app.post('/api/audio/generate', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const reqIds: string[] | undefined = Array.isArray(req.body?.ids) ? req.body.ids : undefined;
    const force = Boolean(req.body?.force);

    const targets = AUDIO_ASSET_MANIFEST.filter(
      (spec) => !reqIds || reqIds.length === 0 || reqIds.includes(spec.id),
    );

    const results: {
      id: string;
      filename: string;
      status: 'generated' | 'skipped' | 'error';
      bytes?: number;
      error?: string;
    }[] = [];

    for (const spec of targets) {
      const fullPath = path.join(PUBLIC_AUDIO_DIR, spec.filename);
      if (!force && fs.existsSync(fullPath) && fs.statSync(fullPath).size > 2048) {
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'skipped',
          bytes: fs.statSync(fullPath).size,
        });
        continue;
      }

      try {
        const out = await generateAssetWithGemini(ai, spec);
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'generated',
          bytes: out.bytes,
        });
      } catch (err) {
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const failed = results.filter((r) => r.status === 'error');
    res.status(failed.length === results.length && results.length > 0 ? 500 : 200).json({
      generatedCount: results.filter((r) => r.status === 'generated').length,
      skippedCount: results.filter((r) => r.status === 'skipped').length,
      errorCount: failed.length,
      results,
    });
  });

  // Status of generated offline PBR textures in /public/textures
  app.get('/api/textures/status', (_req, res) => {
    const assets = TEXTURE_ASSET_MANIFEST.map((spec) => {
      const fullPath = path.join(PUBLIC_TEXTURES_DIR, spec.filename);
      const exists = fs.existsSync(fullPath);
      const bytes = exists ? fs.statSync(fullPath).size : 0;
      return {
        id: spec.id,
        filename: spec.filename,
        label: spec.label,
        exists: exists && bytes > 2048,
        bytes,
      };
    });
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      assets,
    });
  });

  // Server-side Gemini image generator route (saves seamless 512x512 JPEGs to /public/textures)
  app.post('/api/textures/generate', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const reqIds: string[] | undefined = Array.isArray(req.body?.ids) ? req.body.ids : undefined;
    const force = Boolean(req.body?.force);

    const targets = TEXTURE_ASSET_MANIFEST.filter(
      (spec) => !reqIds || reqIds.length === 0 || reqIds.includes(spec.id),
    );

    const results: {
      id: string;
      filename: string;
      status: 'generated' | 'skipped' | 'error';
      bytes?: number;
      error?: string;
    }[] = [];

    for (const spec of targets) {
      const fullPath = path.join(PUBLIC_TEXTURES_DIR, spec.filename);
      if (!force && fs.existsSync(fullPath) && fs.statSync(fullPath).size > 2048) {
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'skipped',
          bytes: fs.statSync(fullPath).size,
        });
        continue;
      }

      try {
        const out = await generateTextureWithGemini(ai, spec);
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'generated',
          bytes: out.bytes,
        });
      } catch (err) {
        results.push({
          id: spec.id,
          filename: spec.filename,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const failed = results.filter((r) => r.status === 'error');
    res.status(failed.length === results.length && results.length > 0 ? 500 : 200).json({
      generatedCount: results.filter((r) => r.status === 'generated').length,
      skippedCount: results.filter((r) => r.status === 'skipped').length,
      errorCount: failed.length,
      results,
    });
  });

  // Serve generated audio & textures directly during dev & production
  fs.mkdirSync(PUBLIC_AUDIO_DIR, {recursive: true});
  fs.mkdirSync(PUBLIC_TEXTURES_DIR, {recursive: true});
  app.use('/audio', express.static(PUBLIC_AUDIO_DIR));
  app.use('/textures', express.static(PUBLIC_TEXTURES_DIR));

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    // Serve a clean, zero-WebSocket /@vite/client shim so Vite dev CSS and React
    // modules run with zero failing HMR WebSocket connections in proxied/Cloud Run previews.
    const NO_WS_VITE_CLIENT = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
  }
  sheetsMap.delete(id);
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  const ctx = {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
  return ctx;
}
export class ErrorOverlay {}
`;

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(NO_WS_VITE_CLIENT);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[SKYLINE ZERO] Server running on http://0.0.0.0:${port}`);

    // Non-blocking background sync of any newly added Gemini audio assets
    const ai = createGeminiClient();
    if (ai) {
      const missing = AUDIO_ASSET_MANIFEST.filter((spec) => {
        const fullPath = path.join(PUBLIC_AUDIO_DIR, spec.filename);
        return !fs.existsSync(fullPath) || fs.statSync(fullPath).size <= 2048;
      });
      if (missing.length > 0) {
        void (async () => {
          console.log(
            `[SKYLINE ZERO] Generating ${missing.length} new Gemini audio asset(s) in background...`,
          );
          for (const spec of missing) {
            try {
              const out = await generateAssetWithGemini(ai, spec);
              console.log(`[SKYLINE ZERO] Generated ${spec.filename} (${out.bytes} bytes)`);
            } catch (err) {
              console.warn(
                `[SKYLINE ZERO] Skipping ${spec.filename}:`,
                err instanceof Error ? err.message : String(err),
              );
            }
          }
        })();
      }
    }
  });
}

startServer().catch((err) => {
  console.error('[SKYLINE ZERO] Server failed to start:', err);
  process.exit(1);
});
