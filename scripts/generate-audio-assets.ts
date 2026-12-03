#!/usr/bin/env tsx
/**
 * SKYLINE ZERO — Gemini API Audio & SFX CLI Generator
 *
 * Uses Google's `@google/genai` SDK with Lyria (`lyria-3-clip-preview`) to generate
 * studio-quality offline MP3 radio tracks and realistic VTOL flight sound effects
 * directly into `/public/audio/` (which Vite bundles offline into the Android APK).
 *
 * Usage:
 *   npm run generate:audio
 *   npm run generate:audio -- --only radio_vice_pulse,sfx_liftoff --force
 *   npm run generate:audio -- --via-server http://127.0.0.1:3000
 */
import 'dotenv/config';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import {AUDIO_ASSET_MANIFEST, type AudioAssetSpec} from './audio-manifest.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'public', 'audio');

function hasFfmpeg(): boolean {
  try {
    execFileSync('ffmpeg', ['-version'], {stdio: 'ignore'});
    return true;
  } catch {
    return false;
  }
}

/**
 * Post-processes generated Lyria MP3 audio with ffmpeg:
 * - Normalizes integrated loudness cleanly for mobile speakers
 * - Trims one-shot SFX with smooth click-free fade-in / fade-out
 * - Applies tail-to-head crossfade on loops for seamless zero-pop playback
 */
export function postProcessAudioFile(
  rawPath: string,
  finalPath: string,
  spec: AudioAssetSpec,
  rawIsPcm24k = false,
): void {
  if (!hasFfmpeg()) {
    fs.copyFileSync(rawPath, finalPath);
    return;
  }

  const lufs = spec.targetLufs ?? -15;
  const startSec = spec.startOffsetSec ?? 0;

  if (spec.category === 'talk_show') {
    const inputArgs = rawIsPcm24k
      ? ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', rawPath]
      : ['-i', rawPath];
    // Warm, punchy FM morning-drive talk radio vocal mastering (clear over engine hum)
    const filter = `highpass=f=85,lowpass=f=9800,equalizer=f=220:t=q:w=1.2:g=2.2,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-16dB:ratio=3.0:attack=6:release=90,afade=t=in:st=0:d=0.04,loudnorm=I=${lufs}:TP=-1.2:LRA=8`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        ...inputArgs,
        '-af',
        filter,
        '-ac',
        '1',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '128k',
        finalPath,
      ],
      {stdio: 'ignore'},
    );
    return;
  }

  if (spec.category === 'scanner') {
    const inputArgs = rawIsPcm24k
      ? ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', rawPath]
      : ['-i', rawPath];
    // Crisp, highly intelligible aviation/police VHF voice EQ (no muddy distortion)
    const filter = `highpass=f=260,lowpass=f=3450,acompressor=threshold=-18dB:ratio=3.2:attack=8:release=80,afade=t=in:st=0:d=0.02,loudnorm=I=${lufs}:TP=-1.5:LRA=8`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        ...inputArgs,
        '-af',
        filter,
        '-ac',
        '1',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '96k',
        finalPath,
      ],
      {stdio: 'ignore'},
    );
    return;
  }

  if (spec.category === 'sfx_oneshot' && spec.trimSeconds) {
    const dur = spec.trimSeconds;
    const fadeOutStart = Math.max(0.1, dur - 0.28);
    const filter = `afade=t=in:st=0:d=0.03,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=0.28,loudnorm=I=${lufs}:TP=-1.5:LRA=11`;
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(startSec),
        '-i',
        rawPath,
        '-t',
        String(dur),
        '-af',
        filter,
        '-c:a',
        'libmp3lame',
        '-b:a',
        '128k',
        finalPath,
      ],
      {stdio: 'ignore'},
    );
    return;
  }

  if ((spec.category === 'sfx_loop' || spec.category === 'radio') && spec.seamlessLoopFadeSec) {
    const fade = spec.seamlessLoopFadeSec;
    const args: string[] = ['-y'];
    if (startSec > 0) {
      args.push('-ss', String(startSec));
    }
    args.push('-i', rawPath);
    if (spec.trimSeconds) {
      args.push('-t', String(spec.trimSeconds));
    }

    // Smoothly normalize & shape head/tail fades so looping never clicks on Android WebView
    const trimDur = spec.trimSeconds ?? 29.0;
    const fadeOutStart = Math.max(1, trimDur - fade);
    const filter =
      spec.category === 'sfx_loop'
        ? `afade=t=in:st=0:d=${fade},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fade},loudnorm=I=${lufs}:TP=-1.5:LRA=11`
        : `afade=t=in:st=0:d=0.18,afade=t=out:st=28.8:d=0.6,loudnorm=I=${lufs}:TP=-1.5:LRA=11`;

    args.push(
      '-af',
      filter,
      '-c:a',
      'libmp3lame',
      '-b:a',
      spec.category === 'radio' ? '128k' : '96k',
      finalPath,
    );
    execFileSync('ffmpeg', args, {stdio: 'ignore'});
    return;
  }

  fs.copyFileSync(rawPath, finalPath);
}

export async function generateAssetWithGemini(
  ai: GoogleGenAI,
  spec: AudioAssetSpec,
): Promise<{id: string; path: string; bytes: number}> {
  fs.mkdirSync(OUTPUT_DIR, {recursive: true});
  const tmpPath = path.join(OUTPUT_DIR, `.tmp_${spec.filename}.raw`);
  const finalPath = path.join(OUTPUT_DIR, spec.filename);

  let rawBuffer: Buffer;
  let rawIsPcm24k = false;

  if (spec.category === 'talk_show' && spec.dialogueParts && spec.speakers?.length === 2) {
    const response = await ai.models.generateContent({
      model: spec.model,
      contents: [
        {
          role: 'user',
          parts: spec.dialogueParts.map((part) => ({
            text: part.text,
            speechMetadata: {
              speaker: part.speaker,
              style: part.style,
            },
          })),
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: spec.speakers.map((s) => ({
              speaker: s.speaker,
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: s.voiceName,
                },
              },
            })),
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => p.inlineData?.data);
    if (!audioPart?.inlineData?.data) {
      throw new Error(`No talk_show TTS audio returned by ${spec.model} for ${spec.id}`);
    }
    rawBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
    const isRiffWav =
      rawBuffer.length > 4 && rawBuffer.subarray(0, 4).toString('ascii') === 'RIFF';
    const mime = audioPart.inlineData.mimeType || '';
    rawIsPcm24k =
      !isRiffWav && (mime.includes('L16') || mime.includes('pcm') || !mime.includes('mpeg'));
  } else if (spec.category === 'scanner') {
    const response = await ai.models.generateContent({
      model: spec.model,
      contents: [
        {
          role: 'user',
          parts: [{text: spec.prompt}],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: spec.voiceName || 'Charon',
            },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => p.inlineData?.data);
    if (!audioPart?.inlineData?.data) {
      throw new Error(`No TTS audio data returned by ${spec.model} for ${spec.id}`);
    }
    rawBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
    const isRiffWav =
      rawBuffer.length > 4 && rawBuffer.subarray(0, 4).toString('ascii') === 'RIFF';
    const mime = audioPart.inlineData.mimeType || '';
    rawIsPcm24k = !isRiffWav && (mime.includes('L16') || mime.includes('pcm') || !mime.includes('mpeg'));
  } else {
    const response = await ai.models.generateContentStream({
      model: spec.model,
      contents: spec.prompt,
    });

    const audioChunks: Buffer[] = [];
    for await (const chunk of response) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;
      for (const part of parts) {
        if (part.inlineData?.data) {
          audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
        }
      }
    }

    if (audioChunks.length === 0) {
      throw new Error(`No audio data returned by ${spec.model} for ${spec.id}`);
    }
    rawBuffer = Buffer.concat(audioChunks);
  }

  fs.writeFileSync(tmpPath, rawBuffer);

  try {
    postProcessAudioFile(tmpPath, finalPath, spec, rawIsPcm24k);
  } finally {
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
  }

  const stat = fs.statSync(finalPath);
  return {id: spec.id, path: finalPath, bytes: stat.size};
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const onlyIdx = args.indexOf('--only');
  const onlySet =
    onlyIdx >= 0 && args[onlyIdx + 1]
      ? new Set(
          args[onlyIdx + 1]
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        )
      : null;

  const viaServerIdx = args.indexOf('--via-server');
  const serverUrl = viaServerIdx >= 0 ? args[viaServerIdx + 1] || 'http://127.0.0.1:3000' : null;

  const targets = AUDIO_ASSET_MANIFEST.filter((a) => !onlySet || onlySet.has(a.id));
  if (targets.length === 0) {
    console.error('[SKYLINE AUDIO CLI] No matching asset IDs found.');
    process.exit(1);
  }

  if (serverUrl) {
    console.log(`[SKYLINE AUDIO CLI] Requesting generation via local server ${serverUrl} ...`);
    const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/audio/generate`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        ids: targets.map((t) => t.id),
        force,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      console.error('[SKYLINE AUDIO CLI] Server generation failed:', json);
      process.exit(1);
    }
    console.log('[SKYLINE AUDIO CLI] Completed:', JSON.stringify(json, null, 2));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(
      '[SKYLINE AUDIO CLI] GEMINI_API_KEY is not set in this shell. Set GEMINI_API_KEY in your environment/.env, or pass --via-server http://127.0.0.1:3000.',
    );
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  console.log(`[SKYLINE AUDIO CLI] Generating ${targets.length} studio audio assets with Gemini Lyria...`);
  for (const spec of targets) {
    const outPath = path.join(OUTPUT_DIR, spec.filename);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 2048) {
      console.log(`  [SKIP] ${spec.id} (${spec.filename} already exists; use --force to regenerate)`);
      continue;
    }
    console.log(`  [GEN]  ${spec.id} -> ${spec.filename} (${spec.model})...`);
    const result = await generateAssetWithGemini(ai, spec);
    console.log(`  [OK]   ${result.id}: ${(result.bytes / 1024).toFixed(1)} KB`);
  }

  console.log('[SKYLINE AUDIO CLI] All requested audio assets ready in /public/audio!');
}

// Run when invoked directly as CLI
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  runCli().catch((err) => {
    console.error('[SKYLINE AUDIO CLI] Error:', err);
    process.exit(1);
  });
}
