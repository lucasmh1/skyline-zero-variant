# AI Studio prompt — variant only

Attach **only** these two repos:

1. `lucasmh1/skyline-zero-variant` — this is the game you edit
2. `mrdoob/slop-newyork` — read-only reference (MIT)

Do **not** open, clone, or edit `lucasmh1/skyline-zero-android`. That is the Play Store game. If a tool offers it, refuse it.

---

You are inside `lucasmh1/skyline-zero-variant`. It is a separate Android app (`applicationId` `com.skylinezero.variant`). Stack is Three.js + TypeScript + WebGL in a WebView, not WebGPU. The world is `createCoastalCityWorld` in `src/game/world/CoastalCityWorld.ts`. It returns `CoastalWorldHandle`, merges geometries, and already has the Aurelia ocean, sky, lighting presets, and `StaticBoxCollider` list. Keep the coast.

Reference only: `mrdoob/slop-newyork`. Read `PORTING.md`, `js/building-footprints.js`, `js/building-details.js`, `js/cars.js`. Do not copy that repo in. Do not switch to `WebGPURenderer` or TSL. Do not copy `nyc-geodata`, `building-geodata`, or `landmarks.js`. Do not ship Manhattan or OpenStreetMap geometry. If you adapt a substantial chunk of their code, add `THIRD_PARTY_NOTICES.md`:

> Building and traffic techniques adapted from Slop New York, Copyright (c) 2026 Mr.doob, MIT License.

## Do not touch

- `src/game/physics/FlightPhysics.ts`
- `src/game/camera/CameraController.ts`
- `src/game/core/SkylineEngine.ts`
- `src/game/aircraft/**`
- `src/game/missions/**`
- `src/game/audio/**`
- `src/game/ui/**`
- `src/game/data/catalog.ts`
- `android/**` except you must leave `applicationId` as `com.skylinezero.variant`
- The signature of `createCoastalCityWorld`
- The `CoastalWorldHandle` fields already returned
- Any file in `lucasmh1/skyline-zero-android`

If a change needs a protected file, stop and say so.

## The only change

Add `src/game/world/CityDensityPass.ts` and call it from `createCoastalCityWorld`. Do not rewrite the big world file.

1. Keep the existing streets, shoreline, islands, and pads.
2. Height-banded facades on current blocks: low storefronts, mid glass, tall lit towers. One canvas texture, repeat UVs, merged geometry. No mesh per building.
3. A setback box on tall towers, merged into the same band.
4. Every new solid becomes a `StaticBoxCollider` `{cx, cy, cz, hx, hy, hz}`.
5. Instanced street traffic on existing roads. One `InstancedMesh`, moved inside the existing `update(dt, elapsed, aircraftPos)`. No per-frame allocations.
6. Low graphics / software GL: fewer cars, no extra lights.

Leave the sky shader, ocean shader, and lighting presets alone.

## Done when

- The project still builds.
- Flight, camera, missions, and `applicationId` are unchanged.
- New city draw calls are merged or instanced.
- The coast still reads as Aurelia, not Manhattan.
- Every commit is on `lucasmh1/skyline-zero-variant` only.
