# SKYLINE ZERO — Android Studio Handoff & Update Notes (v2.5.0)

**App:** SKYLINE ZERO (`com.skylinezero.game`)  
**Publisher:** Hemlani Digital  
**Release Manifest Version:** `v2.5.0` (Build Date: `2026.12.02`)  
**Target Android SDK:** `compileSdk = 36` / `targetSdk = 36` / `minSdk = 26`  
**Bundled Web Assets Location:** `android/app/src/main/assets/www`

---

## 1. Summary of All Updates Included in This Build

### A. Fullscreen Intro & Reward Videos + Samsung Galaxy S23 Edge-to-Edge Theme Fixes
- **True Edge-to-Edge Video Playback (`src/game/ui/SplashScreen.tsx`, `src/game/ui/MilitaryUnlockSplash.tsx`):**
  - Updated both intro splash and military reward `<video>` elements to `w-full h-full landscape:object-cover portrait:object-contain object-center` so 16:9 / wide-aspect phones (such as Samsung Galaxy S23 at `19.5:9`) fill the full display edge-to-edge in landscape with zero letterboxing while remaining uncropped in portrait.
  - Added a one-tap **Full Screen** toggle button (`document.documentElement.requestFullscreen()`) on the intro splash for non-native web/mobile browsers.
- **Android Display-Cutout & Wide-Aspect Support:**
  - Created `android/app/src/main/res/values-v28/themes.xml` (`android:windowLayoutInDisplayCutoutMode = shortEdges`).
  - Created `android/app/src/main/res/values-v30/themes.xml` (`android:windowLayoutInDisplayCutoutMode = always` — eliminates black camera-cutout pillarboxes on Samsung One UI / Android 11+ phones including Galaxy S23).
  - Updated `android/app/src/main/AndroidManifest.xml` with `<meta-data android:name="android.max_aspect" android:value="2.4" />`.

### B. Airshow Spectacle & Interactive Flight Playground (`src/game/world/AirshowSpectacle.ts`)
- **Wingtip Airshow Smoke Trails:**
  - Pilot-selectable colored smoke modes: `OFF`, `CYAN`, `GOLD`, `CRIMSON`, and `TRICOLOR` (cyan/gold/crimson alternating streamers).
  - Zero-GC `InstancedMesh` smoke pool (`156` puffs) emitting cleanly from both wingtips during airborne flight.
  - Controlled via keyboard (`K`) or the **Airshow Smoke** row inside the in-flight `SYS` drawer.
- **8 Interactive Mid-Air Aero-Boost Slipstream Rings:**
  - Suspended across key coastal landmarks (Bay Bridge, Harbor Arch, Lighthouse Approach, Marina Promenade, Stadium High Pass, Central Park Corridor, Frontier Dam, and Sunset Pier).
  - Flying through any ring instantly refills **`+45%` Boost Energy**, delivers a **`+20 m/s` forward slipstream surge**, awards **`+150 × streak` Credits** (up to `×8` streak), plays an ascending harmonic slipstream chime (`AudioEngine.playRingBoostChime`), triggers checkpoint haptics, and displays a HUD celebration banner.
- **On-Demand & Victory Aerial Fireworks Salvos:**
  - Launches a 5-shell aerial fireworks barrage ahead of the aircraft with rising tracer trails and `220` radial starlight sparks plus sub-bass boom & starburst crackle audio (`AudioEngine.playFireworkBurst`).
  - Triggerable anytime in flight via keyboard (`J`) or the **Fireworks** button in the `SYS` drawer, and fires automatically upon completing missions or Live Dispatch assignments.

### C. Aurelia Grand Stadium No-Landing Zone Penalty Buzzer
- **Restricted Stadium Airspace Enforcement (`src/game/core/SkylineEngine.ts`):**
  - Attempting to land or descending low into **Aurelia Grand Stadium** (`x: -455, z: -370`, bowl rim `y ≤ 46`) triggers an automatic airspace wave-off safety lift (`7.5s` cooldown).
  - Sounds a loud multi-harmonic **Sports Arena Scoreboard Penalty Buzzer** followed by a stadium PA voice announcement saying **"Please do not interfere."** (`AudioEngine.playStadiumPenaltyBuzzer` — uses bundled studio clip `./audio/sfx_stadium_interfere.mp3` if generated, with automatic Web Speech API fallback).
  - Triggers strong collision haptics and flashes a crimson HUD alert banner: `STADIUM PENALTY · PLEASE DO NOT INTERFERE`.

### D. Startup Update Checker, Update Splash & Masculine Chiseled "Precision Clean" Refresh
- **Automatic Startup Update Check (`public/version.json`, `GET /api/version`, `src/game/ui/UpdateManagerOverlay.tsx`):**
  - Checks latest release manifest on startup (offline Android WebView reads bundled `./version.json`; hosted web server serves live `/api/version`).
  - Presents an interactive **New Update Available** dialog with expandable release highlights, followed by a full-screen **Update Splash Screen** with live progress ring, MB download readout, and 5-stage installation bar.
  - Accessible anytime from **Settings → Check for Updates**.
- **Enhanced Masculine, Chiseled "Precision Clean" Refresh Animation & SFX:**
  - Upgraded the post-update refresh canvas (`SqueakyCleanCanvas`) to a precision aerospace detail-bay aesthetic:
    - Machined gunmetal & brushed-titanium beveled squeegee blade cutting diagonally through dark-steel condensation mist.
    - **68 physically layered hydro-foam & soap bubbles** across 3 realistic scales (`macro`, `mid`, `micro`) featuring dark optical contact shadows, hollow refractive thin-film iridescence, dual curved studio-window specular reflection crescents, aerodynamic drag/buoyancy, and radial micro-mist spray beads on pop.
    - **32 hydrophobic ceramic-glass water droplets** beading and sliding down the glass with dark under-refraction contact shadows.
    - Secondary brushed-steel sheen sweep, razor-sharp anamorphic diamond-cut glints, and a chamfered forged-carbon `PRECISION CLEAN · v2.5.0 CERAMIC FINISH` plate.
  - Upgraded `AudioEngine.playSqueakyCleanSweep()` with heavier hydro-blade wash, grounded rubber-on-glass friction squeaks, staggered wet bubble pops, and a deep metallic titanium shimmer punch.

### E. Aircraft Overhaul, Boost Warp G-Force & World Enrichment (Included from Earlier Iterations)
- **KESTREL-V8 Razor** overhauled airframe, symmetric airfoil wings (fixed inverted negative-scale normals), NACA intakes, and fighter canopy (`src/game/aircraft/AircraftModel.ts`).
- **SPECTRE-X9 Phantom** enhanced rudder yaw/roll feel and full 6-DOF aerobatic maneuvers (`X` loop, `Z`/`V` barrel rolls).
- **High-G Afterburner Warp Effect & Audio:** Seat-pinning FOV pull + camera vibration (`src/game/camera/CameraController.ts`), 60fps `BoostWarpOverlay` tunnel (`src/game/ui/BoostWarpOverlay.tsx`), and twin-jet afterburner ignition/release SFX.
- **3D Coastal World, Streetscape & Easter Eggs:** Curbs, 3D homes, swimming pools, traffic lights, hydrants, mailboxes, fixed lighthouse focal beam, dynamic thunder & lightning storms, Waterfront Maglev Monorail, and secret `?` bottom-left Tactical Map override console (`"godmode"` unlock + `"ACCESS DENIED"` siren/voice alarm).

### F. Night Stadium Floodlight Focal Fix & Streamlined 3D Cockpit Overhaul
- **Fixed Stadium Night Floodlight Focal Cones (`src/game/world/LandmarkBeautification.ts`):**
  - Corrected inverted `ConeGeometry` beams on all 4 Aurelia Grand Stadium floodlight towers using quaternion-aligned `CylinderGeometry` focal cones that originate narrowly at each elevated LED lamp bank (`3.0m`) and flare smoothly downward (`28m`) onto the grass pitch, paired with a soft night turf glow pool and subtle upward atmospheric halo.
- **Streamlined, Realistic 3D Cockpit Views Across All Aircraft (`src/game/aircraft/CockpitInterior.ts`, `src/game/aircraft/AircraftModel.ts`, `src/game/camera/CameraController.ts`, `src/game/ui/FlightHud.tsx`):**
  - Replaced boxy cockpit geometry on every aircraft (Luxury VTOLs, KESTREL-V8 Razor, and SPECTRE-X9 Phantom) with sculpted wrap-around dashboards, Alcantara glare shields, brushed satin-titanium trim, soft recessed ambient LED mood-lighting strips, frameless curved-arch holographic HUD combiner glass, ultra-slim peripheral canopy rails, contoured bolstered seats, and live pitch/roll-animated ergonomic butterfly yokes / HOTAS sticks.
  - Added a curved wrap-around panoramic OLED avionics display (`1024×256` procedural canvas texture) showing coastal radar/compass, synthetic-vision horizon & speed/altitude tapes, and twin VTOL thruster arcs.
  - Refined cockpit camera framing (`68°` panoramic FOV with natural pilot sightline) and upgraded the cockpit center reticle to a sleek circular aerospace Flight Path Vector ring.

---

## 2. In-Flight Keyboard & Touch Controls Quick Reference

| Action | Keyboard | Touch / HUD |
| :--- | :--- | :--- |
| Pitch / Roll / Yaw | `W A S D` / Arrow Keys / `Q` `E` | Left Virtual Stick or Phone Tilt Axis |
| Ascend / Descend | `Space` (or `R` climb) / `Ctrl` or `F` | Right Vertical Thrust Slider |
| Afterburner Boost | `B` or `Shift` | `BOOST` Button |
| Cycle Airshow Smoke (`OFF / CYAN / GOLD / CRIMSON / TRICOLOR`) | `K` | `SYS` Drawer → **Airshow Smoke** |
| Launch Aerial Fireworks Salvo | `J` | `SYS` Drawer → **Fireworks** |
| Toggle Landing Assist | `L` | `SYS` Drawer → **Land Assist** |
| Photo Mode | `P` | `SYS` Drawer → **Photo Mode** |
| Cycle Camera / Weather / Map / Tilt | `C` / `G` / `M` / `T` | `SYS` Drawer & Top-Right Anchors |
| Aerobatic Loop / Barrel Rolls (SPECTRE-X9) | `X` / `Z` / `V` | Aerobatic Action Cluster |

---

## 3. Android Studio Build & Release Checklist

1. **Web Assets Already Synced:**
   - `npm run build:android` compiles Vite production output and copies all files (HTML, JS, CSS, Rapier WASM, images, videos, audio, and `version.json`) into `android/app/src/main/assets/www/`.
2. **Optional Studio TTS Generation for Stadium PA Voice:**
   - The stadium buzzer already speaks `"Please do not interfere."` automatically via Web Speech fallback.
   - If you also want an offline Gemini TTS MP3 baked into the APK, set `GEMINI_API_KEY` and run:
     ```bash
     npm run generate:audio -- --only sfx_stadium_interfere
     npm run build:android
     ```
3. **Open in Android Studio:**
   - Open the `/android` folder in Android Studio (**File → Open → `<project>/android`**).
   - Wait for Gradle Sync (`compileSdk 36`, JDK 17).
4. **Before Publishing to Google Play Console:**
   - Open `android/app/build.gradle.kts` and increment `versionCode` (currently `2` → e.g. `3`) and update `versionName` (e.g. `"2.5.0"`).
   - Ensure `android/keystore.properties` is configured for your release signing key.
   - Run **Build → Generate Signed App Bundle / APK → Android App Bundle (.aab)**.
5. **Recommended Device QA (Galaxy S23 & Foldables):**
   - Verify intro splash video fills edge-to-edge in landscape with no cutout pillarbox.
   - Trigger **Settings → Check for Updates** to preview the update modal, splash progress screen, and `PRECISION CLEAN` titanium-blade + realistic bubbles refresh wash.
   - Fly over **Aurelia Grand Stadium** (northwest of downtown, `x: -455, z: -370`) at **Night** (`G` weather cycle) to confirm floodlight cones flare cleanly downward onto the field, and attempt to land to verify the penalty buzzer, `"Please do not interfere."` voice alert, and wave-off lift.
   - Switch to **Cockpit View** (`C`) across Luxury VTOL, KESTREL-V8, and SPECTRE-X9 to confirm the streamlined curved OLED dashboard, ambient lighting, circular Flight Path Vector reticle, and animated yoke/stick.
   - Open `SYS` in flight to test **Airshow Smoke** colors, **Fireworks** launch, and fly through a glowing **Aero-Boost Slipstream Ring**.
