# AI Studio prompt — city pass only

Paste the block below into Google AI Studio with **two** repos attached:

1. This game: `lucasmh1/skyline-zero-android` (work on a new branch, not `main`)
2. Reference only: `mrdoob/slop-newyork` (MIT). Read `PORTING.md`, `js/building-footprints.js`, `js/building-details.js`, and `js/cars.js`. Do not copy the repo in.

Do not use the throwaway SKYLINE ZERO preview demo as a base. It is not this game.

---

You are editing SKYLINE ZERO, an Android WebView game. Stack is Three.js + TypeScript + WebGL, not WebGPU. The world is built by `createCoastalCityWorld` in `src/game/world/CoastalCityWorld.ts`. It already returns a `CoastalWorldHandle`, merges geometries, owns the ocean, sky, lighting presets, and `StaticBoxCollider` list. The city is the fictional Aurelia coast. Keep that.

## Do not touch

- `src/game/physics/FlightPhysics.ts`
- `src/game/camera/CameraController.ts`
- `src/game/core/SkylineEngine.ts`
- `src/game/aircraft/**`
- `src/game/missions/**`
- `src/game/audio/**`
- `src/game/ui/**`
- `src/game/data/catalog.ts`
- `android/**`, Gradle, `applicationId`
- The signature of `createCoastalCityWorld`
- The `CoastalWorldHandle` fields already returned

If a change needs one of those files, stop and say so. Do not edit them.

## Do not import from Slop New York

Slop New York is WebGPU + TSL and is built on Manhattan data. Do not:

- switch the renderer to `WebGPURenderer` or add TSL
- copy `nyc-geodata`, `building-geodata`, `landmarks.js`, or any NYC mesh
- ship OpenStreetMap or NYC Open Data geometry (those are not MIT)

MIT applies to their **code**. If you adapt a substantial chunk, keep this notice in `THIRD_PARTY_NOTICES.md`:

> Building and traffic techniques adapted from Slop New York, Copyright (c) 2026 Mr.doob, MIT License.

Prefer rewriting the idea in the existing CoastalCityWorld style over pasting their files.

## The only change

One pass, inside `src/game/world/` only. Add a new module `src/game/world/CityDensityPass.ts` and call it from `createCoastalCityWorld`. Do not rewrite the 170KB world file.

The module should:

1. Reuse the existing street grid and shoreline. Do not move the ocean, beach, islands, or landing pads.
2. Add height-banded facades on the current blocks: low storefronts, mid glass, tall towers with lit windows. Tile a small canvas texture with repeat UVs. No one mesh per building.
3. Add a setback box on towers above a height threshold, same material, merged into the band geometry.
4. Register every new solid as a `StaticBoxCollider` with the same `{cx, cy, cz, hx, hy, hz}` shape the flight code already uses.
5. Add instanced street traffic on existing roads (one `InstancedMesh`, updated in the handle's existing `update(dt, elapsed, aircraftPos)`). Cars must not allocate per frame.
6. Respect `setQuality` / `isSoftwareGl`: fewer cars and no extra lights on the low preset.

Leave lighting presets, sky shader, and ocean shader alone.

## Done when

- `npm run build` still passes.
- Flight, camera, missions, and the Android project are unchanged.
- Draw calls for the new city stay in merged or instanced meshes.
- The coast still reads as Aurelia, not Manhattan.
