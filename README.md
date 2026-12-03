# SKYLINE ZERO Variant

This repository is the **separate variant** (`com.skylinezero.variant`). AI Studio works here only. Do not edit `lucasmh1/skyline-zero-android`.

Prompt: [AISTUDIO.md](AISTUDIO.md).

---

# SKYLINE ZERO

**Own the skies. Build your legacy.**

SKYLINE ZERO is a 3D futuristic VTOL flying game built with **Three.js**, **TypeScript**, **Rapier 3D Physics**, **Vite**, and a native **Android Kotlin WebView** host project designed for landscape mobile gameplay and 100% offline play.

---

## Project Structure

```text
skyline-zero-android/
├── android/                           # Native Android Studio Kotlin project (Gradle KTS)
│   ├── app/
│   │   ├── build.gradle.kts           # Android app config, WebKit, release signing & AAB/APK
│   │   ├── proguard-rules.pro         # Preserves SkylineAndroid JS bridge in release builds
│   │   └── src/main/
│   │       ├── AndroidManifest.xml    # Landscape-locked, hardware accelerated, offline
│   │       ├── assets/www/            # Auto-populated by `npm run build:android`
│   │       ├── java/com/skylinezero/game/MainActivity.kt
│   │       └── res/                   # Adaptive icons, immersive dark theme, loading UI
│   ├── build.gradle.kts
│   ├── settings.gradle.kts
│   ├── gradle.properties
│   ├── gradle/wrapper/gradle-wrapper.properties
│   └── keystore.properties.example
├── src/
│   ├── App.tsx                        # Screen router & Android lifecycle hooks
│   ├── assets/images/                 # Bundled key art & emblem assets
│   └── game/
│       ├── aircraft/AircraftModel.ts  # 14+ part procedural composite VTOL aircraft rigs
│       ├── audio/AudioEngine.ts       # Procedural offline Web Audio synthesizer
│       ├── camera/CameraController.ts # Chase, Cockpit, Cinematic, and 3D Garage Orbit cameras
│       ├── core/SaveManager.ts        # Persistent local + Android SharedPreferences save
│       ├── core/SkylineEngine.ts      # Master Three.js + Rapier + Audio game loop
│       ├── data/catalog.ts            # 4 aircraft, 8 upgrades, skins, 6 pads, 5 missions
│       ├── garage/GarageEnvironment.ts# Dark luxury 3D rotating turntable hangar
│       ├── missions/MissionManager.ts # Cargo, Checkpoints, Precision Landing, VIP, Time Trial
│       ├── physics/FlightPhysics.ts   # Rapier 3D colliders + VTOL flight controller
│       ├── ui/                        # All 10 UI screens + multi-touch Flight HUD
│       └── world/                     # Procedural PBR textures & Aurelia Coastal Metropolis
├── scripts/prepare-android-assets.mjs # Builds Vite game and copies into android/.../assets/www
├── docs/ARCHITECTURE.md               # Technical architecture & extension guide
├── package.json
└── vite.config.ts
```

---

## Core Features

- **4 Unlockable Electric VTOL Aircraft**: *AERO-X1 Vanguard* (starter), *STRATOS-7 Eclipse*, *TITAN-4 Valkyrie*, and *SOLARIS-ZERO Apex*.
- **Rapier 3D Physics & Accessible VTOL Flight**: Vertical takeoff, hover stabilization, forward cruise, pitch/roll/yaw, air-brake, boost with energy regeneration, Landing Assist, and building/pad collision detection.
- **3 Camera Modes**: Third-person Chase (Near / Medium / Far), Immersive Cockpit (3D dashboard + pitch ladder & artificial horizon), and Cinematic Showcase.
- **5 Playable Mission Types + Free Flight**:
  1. **Cargo Delivery** (*Harbor Express*)
  2. **Checkpoint Challenge** (*Skyline Slalom*)
  3. **Precision Landing** (*Apex Touchdown*)
  4. **Passenger Transport** (*Executive Charter* with live cabin comfort rating)
  5. **Time Trial** (*Coastal Velocity Run*)
  6. **Aurelia Free Flight** (open district exploration)
- **3D Aircraft Garage & 8 Performance Upgrades**: 360° touch/mouse orbit turntable, live Paint/Finish/Skin/Thruster FX/Interior customization, and 8 upgrade tracks that directly tune flight performance.
- **100% Offline Core Gameplay**: All 3D models, PBR textures, Web Audio synthesis, Rapier WASM, and bundled UI artwork ship locally inside the APK via AndroidX `WebViewAssetLoader`.

---

## Windows Setup & Android Studio Build Instructions

### Prerequisites (Windows 10 / 11)

1. **Node.js 20 LTS** (includes `npm`): https://nodejs.org/
2. **Android Studio** (Ladybug 2024.2 or newer) with:
   - Android SDK Platform **35** (Android 15)
   - Android SDK Build-Tools **35.x**
   - Embedded **JDK 17** (bundled with Android Studio)
3. **Git for Windows**: https://git-scm.com/

---

### Step 1: Clone & Install Dependencies

Open **PowerShell** or **Command Prompt** in your workspace folder:

```powershell
git clone https://github.com/<your-username>/skyline-zero-android.git
cd skyline-zero-android
npm install
```

### Step 2: Run Local Desktop Preview (Optional)

```powershell
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge.
- **Keyboard Flight Controls**: `WASD` / Arrow Keys (Steer), `Space` / `F` (VTOL Up / Down), `E` / `Q` (Throttle), `Shift` (Boost), `B` (Brake), `L` (Landing Assist), `C` (Camera), `P` / `Esc` (Pause).

### Step 3: Build & Bundle Three.js Game into Android Assets

Run this command before building the Android app whenever you change TypeScript/Three.js code:

```powershell
npm run build:android
```

This compiles the Vite production bundle with relative asset paths (`VITE_ANDROID_BUILD=true`) and mirrors the output directly into `android/app/src/main/assets/www/`.

### Step 4: Open in Android Studio & Build Debug APK

1. Launch **Android Studio**.
2. Click **Open** and select the **`android`** folder inside this repository (`...\skyline-zero-android\android`).
3. Wait for Gradle Sync to finish (Android Studio automatically downloads Gradle 8.9 and AndroidX dependencies).
4. Connect a physical Android device (Android 8.0+ / API 26+, USB Debugging enabled) or launch an Android Emulator with **OpenGL ES 3.0** hardware graphics enabled.
5. Click **Run ▶** to install and play **SKYLINE ZERO** in landscape fullscreen, **or** go to:
   - **Build → Build Bundle(s) / APK(s) → Build APK(s)**
   - Output APK: `android\app\build\outputs\apk\debug\app-debug.apk`

### Step 5: Build Signed Release APK or Play Store App Bundle (AAB)

1. Copy `android\keystore.properties.example` to `android\keystore.properties` and fill in your release keystore path, alias, and passwords (never commit `keystore.properties` or `.jks` files).
2. In Android Studio, open **Build → Generate Signed App Bundle or APK...** (or run from PowerShell inside `android\`):
   - Release APK: `.\gradlew.bat assembleRelease` → `android\app\build\outputs\apk\release\app-release.apk`
   - Play Store AAB: `.\gradlew.bat bundleRelease` → `android\app\build\outputs\bundle\release\app-release.aab`

*(If `gradlew.bat` is not present locally, Android Studio generates the Gradle wrapper automatically on first sync, or run `gradle wrapper` in the `android` folder.)*

---

## Troubleshooting on Windows / Android

- **Blank screen or "Missing assets/www" error**: Run `npm run build:android` from the repository root and confirm `android\app\src\main\assets\www\index.html` exists before rebuilding in Android Studio.
- **Slow FPS on Android Emulator**: In Android Studio Device Manager → Edit AVD → Graphics, choose **Hardware - GLES 2.0/3.0**. Inside the game Pause menu, you can also set Graphics Quality to **Low** for a steady 30 FPS mobile fallback.
- **Audio muted until tap**: Android WebView unlocks Web Audio on the first touch event (tapping **Enter Hangar** on the Splash Screen unlocks all turbine, VTOL, wind, and UI sound synthesizers).
- **WebView debugging**: Debug builds automatically enable Chrome DevTools inspection via `chrome://inspect/#devices` when connected over USB.
