# AI Studio handoff

Paste the prompt below into AI Studio.

- Edit only: `lucasmh1/skyline-zero-variant`
- Read only: `https://github.com/mrdoob/slop-newyork`
- Do not edit: `lucasmh1/skyline-zero-android`

Slop New York has no glTF pack. Borrow procedural generation (`js/buildings.js`, footprints, traffic, trees) and rewrite it as WebGL TypeScript inside `src/game/world/`. Do not switch this game to WebGPU or TSL.

```
You are editing ONLY https://github.com/lucasmh1/skyline-zero-variant
Read-only reference: https://github.com/mrdoob/slop-newyork (MIT). Do not fork it in place. Do not edit lucasmh1/skyline-zero-android.

If skyline-zero-variant has no game source yet, copy it from skyline-zero-android first, then change the Android applicationId so both apps can install side by side. After that, never touch the main repo.

WHAT "ASSETS" MEANS
Slop New York has no glTF or texture pack. Its assets are procedural code plus geodata. Borrow the generation, not a renderer swap.

Use as reference only:
- js/buildings.js, building-footprints.js, building-details.js, fire-escapes.js, storefront-details.js
- js/building-geodata.js and building-geodata.bin.gz
- js/cars.js, traffic.js, road-network.js, road-paint.js
- js/trees.js, street-props.js, street-details.js
- PORTING.md (year-banded facades: pre-1945 masonry, 1945–1979 mixed, 1980+ glass)

Do NOT copy into the flight game:
- main.js, cameras.js, touch-controls.js, gamepad-controls.js
- helicopter.js, vehicle-physics.js, vehicles.js
- city-config.js, city-grid.js, boroughs.js, landmarks.js, nyc-map.js
- tsl-materials.js or anything that requires WebGPURenderer / TSL

STACK LOCK
Skyline is three ^0.187, WebGL, Rapier, React HUD, Android WebView.
Slop is WebGPU + TSL. Do not switch Skyline to WebGPU. Do not add dependencies. Do not replace three. Do not add a second renderer.

DO NOT MODIFY
- src/game/physics/FlightPhysics.ts
- src/game/camera/CameraController.ts
- src/game/core/SkylineEngine.ts (one world-construct call is allowed; show that diff alone)
- src/game/aircraft/**
- src/game/missions/**
- src/game/core/SaveManager.ts
- src/game/audio/**
- android/** except applicationId / app name for this variant

DO
1. Plan first. List files you will add or edit. Wait for nothing — then implement only that list.
2. Put new city code under src/game/world/slop/ as TypeScript.
3. Call it from src/game/world/CoastalCityWorld.ts only. Keep the existing ocean, lighting presets, and coastal layout. Graft denser facades, setbacks, fire-escape/storefront detail, and instanced street traffic into that world. Do not replace Aurelia with a walkable Manhattan.
4. Stay on the existing WebGL scene. InstancedMesh or merged geometries. No per-frame allocations in the traffic loop.
5. Add a MIT notice plus credit: code adapted from mrdoob/slop-newyork. OSM data © OpenStreetMap contributors, ODbL. NYC Open Data if any NYC footprints are used.
6. npm run lint must pass. Do not restyle HUD, missions, or aircraft.

First slice only: year-banded facades and instanced cars on the existing streets. Stop there and summarize the diff.
```
