# SKYLINE ZERO — Technical Architecture

## 1. Hybrid Native Android + Bundled Three.js Architecture

SKYLINE ZERO separates native mobile lifecycle responsibilities from the 3D flight simulation:

- **Native Android Host (`/android`)**:
  - `MainActivity.kt` enforces `sensorLandscape` orientation, edge-to-edge immersive sticky fullscreen (`WindowInsetsControllerCompat`), hardware-accelerated WebView, and zero external internet requirement.
  - `androidx.webkit.WebViewAssetLoader` serves local files from `android/app/src/main/assets/www/` under `https://appassets.androidplatform.net/assets/www/index.html`, ensuring ES modules, Rapier WASM, `localStorage`, and Web Audio work cleanly offline without `file://` CORS limitations.
  - `SkylineAndroidBridge` (`@JavascriptInterface`) provides native `SharedPreferences` save backup (`saveData`/`loadData`), tactile vibration feedback (`vibrate`), and clean exit handling.
  - `window.SkylineGameHooks` receives Android `onPause`, `onResume`, and hardware back-button events to pause flight physics and suspend Web Audio cleanly.

- **3D Flight Game (`/src/game`)**:
  - `core/SkylineEngine.ts`: Manages one persistent `THREE.WebGLRenderer` with software-WebGL detection, `RoomEnvironment` IBL reflections, ACES Filmic tone mapping, and two cleanly separated `THREE.Scene` instances (`cityScene` and `garageScene`).
  - `world/CoastalCityWorld.ts`: Instanced downtown skyline (`InstancedMesh`), animated PBR ocean (`onBeforeCompile` wave displacement), Pacifica International Airport, South Port industrial yard, elevated coastal highway with moving traffic, 6 illuminated VTOL landing pads, surrounding mountain perimeter, atmospheric cloud layer, and 4 dynamic time-of-day presets (`dawn`, `day`, `sunset`, `night`).
  - `physics/FlightPhysics.ts`: Integrates `@dimforge/rapier3d-compat` WASM rigid-body/static-collider world alongside an accessible VTOL aerodynamic controller supporting hover hold, forward cruise, boost energy, Beginner vs. Pro stabilization, and automated Landing Assist.
  - `aircraft/AircraftModel.ts`: Procedural 14+ part composite `THREE.Group` builder supporting 4 distinct airframes with tilting ducted-fan nacelles, spinning rotors, interior cockpit dashboard, and live PBR customization.
  - `audio/AudioEngine.ts`: 100% procedural Web Audio API synthesizer generating electric turbine harmonics, VTOL fan whirr, stereo wind rush, boost afterburner, touchdowns, checkpoints, and UI tones without external `.mp3` dependencies.

## 2. Adding Future Aircraft or Districts

1. **New Aircraft**: Add an `AircraftSpec` entry in `src/game/data/catalog.ts` and extend the geometry proportions in `src/game/aircraft/AircraftModel.ts`. Save sanitization in `SaveManager.ts` automatically initializes upgrade & customization slots for newly added aircraft IDs.
2. **New Missions**: Append a `MissionDefinition` in `src/game/data/catalog.ts` referencing existing or new `LANDING_PADS` and aerial `ring` waypoints.
3. **Re-bundling for Android**: Run `npm run build:android` to refresh `android/app/src/main/assets/www/` before compiling the APK/AAB in Android Studio.
