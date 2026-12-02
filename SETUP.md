# Setup Instructions — SKYLINE ZERO Variant

This variant starts empty. Follow these steps on your local machine to seed it from the main production repo and prepare it for independent development and release.

## 1. Clone both repositories

```bash
git clone https://github.com/lucasmh1/skyline-zero-android.git
git clone https://github.com/lucasmh1/skyline-zero-variant.git
```

## 2. Copy the source tree into the variant

From the directory that contains both clones:

```bash
# Copy everything except .git
cp -r skyline-zero-android/* skyline-zero-variant/
cp -r skyline-zero-android/.[^.]* skyline-zero-variant/ 2>/dev/null || true

# Remove any accidental git history from the copy
rm -rf skyline-zero-variant/.git
```

(Or use `rsync -av --exclude='.git' skyline-zero-android/ skyline-zero-variant/`)

## 3. Make the Android app a distinct variant

Edit `android/app/build.gradle.kts` and change:

- `applicationId` to something unique, e.g. `com.skylinezero.variant` or `com.skylinezero.ny`
- Optionally update `versionName` / `versionCode` to start fresh (e.g. `1.0.0-variant`)

Also update the app name in `android/app/src/main/res/values/strings.xml` if desired (e.g. "SKYLINE ZERO Variant").

## 4. Install dependencies and verify

```bash
cd skyline-zero-variant
npm install
npm run dev          # desktop preview
npm run build:android  # prepare assets for Android Studio
```

Then open the `android` folder in Android Studio and confirm it builds.

## 5. Commit the seeded project

```bash
cd skyline-zero-variant
git add .
git commit -m "Seed variant from main skyline-zero-android"
git push
```

## 6. Next development focus

Work primarily in `src/game/world/` (especially `CoastalCityWorld.ts` and related modules) to experiment with enhanced procedural city features. Keep flight physics, camera, missions, and the Android pipeline stable.

---

After seeding, this repo becomes the independent variant ready for testing and separate release.
