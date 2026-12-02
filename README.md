# SKYLINE ZERO Variant

**Official separate variant** of SKYLINE ZERO, intended for independent testing and release.

This edition focuses on enhanced procedural city generation (techniques inspired by [mrdoob/slop-newyork](https://github.com/mrdoob/slop-newyork)) while preserving the core flight, aircraft, mission, and Android systems of the original.

Main production game: [lucasmh1/skyline-zero-android](https://github.com/lucasmh1/skyline-zero-android) (private)

## Purpose

- Experiment with denser / more varied procedural city features (building extrusion, facade variation, instanced traffic, etc.) without risking the main Play Store build.
- Ship and test this variant independently (different package name, versioning, and Play Console listing if desired).
- Keep the Aurelia coastal aesthetic and mobile performance targets as the baseline, with optional enhancements layered on top.

## Architecture notes (from main repo)

- **Stack**: Three.js + TypeScript + Rapier 3D + Vite + React UI → Android Kotlin WebView (landscape, offline).
- **City core**: `src/game/world/CoastalCityWorld.ts` (large procedural generator with ocean, lighting presets, merged geometries, modular helpers).
- **Protected systems** (keep intact unless deliberately forking):
  - Flight physics (`FlightPhysics.ts`)
  - Camera
  - Main engine loop
  - Missions, saves, aircraft, Android build pipeline

## Recommended development approach

1. Copy the relevant source tree from the main repo into this variant when ready to start real work.
2. Make city-generation changes additive and modular inside `src/game/world/`.
3. Test thoroughly on desktop (`npm run dev`) before Android builds.
4. Use a distinct `applicationId` in the Android project so both apps can be installed side-by-side.
5. Retain MIT attribution for any code adapted from Slop New York.

## License notes

- Original SKYLINE ZERO code remains yours.
- Code adapted from Slop New York requires the MIT license notice and attribution to mrdoob.
- Any external data (OSM, etc.) keeps its own license.

---

This repository is the dedicated home for the variant. The earlier sandbox repo (`skyline-zero-sandbox`) can be archived once this one is fully set up.
