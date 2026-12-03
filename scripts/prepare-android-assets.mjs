#!/usr/bin/env node
import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');
const androidAssetsDir = path.join(
  projectRoot,
  'android',
  'app',
  'src',
  'main',
  'assets',
  'www',
);

console.log('[SKYLINE ZERO] Building Three.js + Rapier game bundle for Android WebView...');
execSync('npx vite build', {
  cwd: projectRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_ANDROID_BUILD: 'true',
  },
});

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  throw new Error('Vite build failed: dist/index.html was not produced.');
}

console.log(`[SKYLINE ZERO] Syncing bundle into ${androidAssetsDir} ...`);
fs.rmSync(androidAssetsDir, {recursive: true, force: true});
fs.mkdirSync(androidAssetsDir, {recursive: true});
fs.cpSync(distDir, androidAssetsDir, {recursive: true, force: true});

console.log('[SKYLINE ZERO] Android WebView assets ready! Open /android in Android Studio to build APK/AAB.');
