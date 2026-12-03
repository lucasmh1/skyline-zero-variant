import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import {TEXTURE_ASSET_MANIFEST, type TextureAssetSpec} from './texture-manifest.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_TEXTURES_DIR = path.join(ROOT_DIR, 'public', 'textures');

export interface GeneratedTextureResult {
  id: string;
  filename: string;
  bytes: number;
}

function optimizeImageToJpeg(rawBuffer: Buffer, inputExt: string, outputPath: string, size: number) {
  const tmpPath = path.join(
    os.tmpdir(),
    `skyline_tex_${Date.now()}_${Math.random().toString(36).slice(2)}.${inputExt}`,
  );
  fs.writeFileSync(tmpPath, rawBuffer);
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        tmpPath,
        '-vf',
        `scale=${size}:${size}:flags=lanczos`,
        '-q:v',
        '3',
        outputPath,
      ],
      {stdio: 'pipe'},
    );
  } finally {
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
  }
}

export async function generateTextureWithGemini(
  ai: GoogleGenAI,
  spec: TextureAssetSpec,
): Promise<GeneratedTextureResult> {
  fs.mkdirSync(PUBLIC_TEXTURES_DIR, {recursive: true});

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite-image',
    contents: {
      parts: [{text: spec.prompt}],
    },
    config: {
      imageConfig: {
        aspectRatio: '1:1',
      },
    },
  });

  let rawBuffer: Buffer | null = null;
  let mimeType = 'image/png';

  for (const part of response.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.data) {
      rawBuffer = Buffer.from(part.inlineData.data, 'base64');
      mimeType = part.inlineData.mimeType ?? 'image/png';
      break;
    }
  }

  if (!rawBuffer || rawBuffer.length < 1024) {
    throw new Error(`Gemini returned empty image payload for ${spec.id}`);
  }

  const outPath = path.join(PUBLIC_TEXTURES_DIR, spec.filename);
  const ext = mimeType.includes('jpeg') || mimeType.includes('jpg') ? 'jpg' : 'png';

  try {
    optimizeImageToJpeg(rawBuffer, ext, outPath, spec.size);
  } catch {
    // Fallback to raw write if ffmpeg is unavailable
    fs.writeFileSync(outPath, rawBuffer);
  }

  const bytes = fs.statSync(outPath).size;
  return {
    id: spec.id,
    filename: spec.filename,
    bytes,
  };
}

async function runCli() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const viaServerIdx = args.indexOf('--via-server');
  const viaServerUrl =
    viaServerIdx >= 0 && args[viaServerIdx + 1] ? args[viaServerIdx + 1] : null;
  const onlyIdx = args.indexOf('--only');
  const onlyIds =
    onlyIdx >= 0 && args[onlyIdx + 1]
      ? args[onlyIdx + 1]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

  if (viaServerUrl) {
    const endpoint = `${viaServerUrl.replace(/\/+$/, '')}/api/textures/generate`;
    console.log(`[SKYLINE ZERO] Generating textures via server: ${endpoint}`);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ids: onlyIds, force}),
    });
    const json = (await res.json()) as {
      generatedCount?: number;
      skippedCount?: number;
      errorCount?: number;
      error?: string;
      results?: {id: string; status: string; bytes?: number; error?: string}[];
    };
    if (!res.ok) {
      console.error('[SKYLINE ZERO] Server texture generation failed:', json);
      process.exit(1);
    }
    for (const r of json.results ?? []) {
      console.log(
        `  - ${r.id}: ${r.status}${r.bytes ? ` (${(r.bytes / 1024).toFixed(1)} KB)` : ''}${r.error ? ` — ${r.error}` : ''}`,
      );
    }
    console.log(
      `[SKYLINE ZERO] Done: ${json.generatedCount ?? 0} generated, ${json.skippedCount ?? 0} skipped, ${json.errorCount ?? 0} errors.`,
    );
    if ((json.errorCount ?? 0) > 0) process.exit(1);
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY is required (or pass --via-server http://127.0.0.1:3000).');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });

  const targets = TEXTURE_ASSET_MANIFEST.filter(
    (s) => !onlyIds || onlyIds.length === 0 || onlyIds.includes(s.id),
  );

  for (const spec of targets) {
    const outPath = path.join(PUBLIC_TEXTURES_DIR, spec.filename);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 2048) {
      console.log(`  - ${spec.id}: skipped (exists)`);
      continue;
    }
    console.log(`  - Generating ${spec.id} (${spec.label})...`);
    const result = await generateTextureWithGemini(ai, spec);
    console.log(`    ✓ ${result.filename} (${(result.bytes / 1024).toFixed(1)} KB)`);
  }
}

const invokedAsScript =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (invokedAsScript) {
  runCli().catch((err) => {
    console.error('[SKYLINE ZERO] Texture generation error:', err);
    process.exit(1);
  });
}
