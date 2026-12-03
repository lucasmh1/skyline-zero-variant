import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import {LANDING_PADS, MISSIONS} from '../data/catalog';
import type {GraphicsQuality} from '../types';
import type {StaticBoxCollider} from './CoastalCityWorld';

export interface StreetscapeHandle {
  update: (dt: number, elapsed: number) => void;
  setQuality: (q: GraphicsQuality) => void;
  dispose: () => void;
}

/**
 * Builds rich, tactile 3D street-level architecture & residential neighborhoods for SKYLINE ZERO:
 *  - Raised 3D granite curbs, concrete sidewalks, driveways & zebra crosswalks
 *  - Animated working 3D cantilevered traffic lights cycling Red / Amber / Green
 *  - 55+ multi-part 3D coastal homes (stucco walls, attached garages, front porches,
 *    pitched roofs, brick chimneys, glowing windows, manicured lawns & privacy fences)
 *  - 40+ recessed 3D swimming pools (travertine decks, shimmering turquoise water,
 *    diving boards, poolside sun loungers & umbrellas)
 *  - Instanced 3D fire hydrants & roadside mailboxes with raised red flags
 */
export function createStreetscapeDetails(
  parentGroup: THREE.Group,
  colliders: StaticBoxCollider[],
): StreetscapeHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_3d_streetscape';
  parentGroup.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const mergeParts = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const cleaned = parts.map((raw) => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      if (g.getAttribute('uv')) g.deleteAttribute('uv');
      if (g.getAttribute('color')) g.deleteAttribute('color');
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      raw.dispose();
      return g;
    });
    const merged = BufferGeometryUtils.mergeGeometries(cleaned, false);
    cleaned.forEach((g) => g.dispose());
    if (!merged) return trackGeo(new THREE.BoxGeometry(1, 1, 1));
    merged.computeVertexNormals();
    return trackGeo(merged);
  };

  // Deterministic PRNG
  let seed = 44719;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  const padClearZones = LANDING_PADS.map((p) => ({x: p.position[0], z: p.position[2], r: 50}));
  const obstacleClearZones = MISSIONS.filter((m) => m.type === 'obstacle_challenge').flatMap((m) =>
    m.waypoints.map((wp) => ({x: wp.position[0], z: wp.position[2], r: 38})),
  );
  const isClear = (x: number, z: number, extraR = 0): boolean => {
    if (padClearZones.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + extraR)) return false;
    if (obstacleClearZones.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + extraR)) return false;
    return true;
  };

  // Shared PBR streetscape materials
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x262d38, roughness: 0.86, metalness: 0.08}),
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xd8dde4, roughness: 0.82, metalness: 0.05}),
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xb4bcc8, roughness: 0.78, metalness: 0.08}),
  );
  const crosswalkMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.65, metalness: 0.05}),
  );
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x3ea856, roughness: 0.92, metalness: 0.02}),
  );
  const fenceMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.72, metalness: 0.04}),
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xcbd2db, roughness: 0.82, metalness: 0.06}),
  );

  // =========================================================================
  // 1. RESIDENTIAL NEIGHBORHOOD STREETS, RAISED 3D CURBS, SIDEWALKS & CROSSWALKS
  // =========================================================================
  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  // New curbed residential neighborhood asphalt lanes in Aurelia Palms Estates (South Mainland)
  // & Midtown West Bungalows
  const resRoads: [number, number, number, number][] = [
    // [cx, cz, widthX, lengthZ]
    [-55, 415, 290, 12], // Palm Crest Way (E-W)
    [-55, 520, 290, 12], // Sunset Pool Blvd (E-W)
    [-95, 415, 13, 330], // South Extension of Downtown Blvd linking to neighborhoods
    [35, 468, 12, 160], // Coastal Estates Drive (N-S)
    [-168, 275, 118, 11], // Midtown West Bungalow Lane (E-W)
  ];
  for (const [rx, rz, rw, rl] of resRoads) {
    const road = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 0.22, rl)), asphaltMat);
    road.position.set(rx, 4.02, rz);
    road.receiveShadow = true;
    group.add(road);
  }

  // Build raised 3D granite curbs + concrete sidewalks flanking all Downtown & Residential streets
  interface StripSpec {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
  }
  const curbStrips: StripSpec[] = [];
  const sidewalkStrips: StripSpec[] = [];

  const addRoadCurbsNS = (roadCenterX: number, halfRoadW: number, zStart: number, zEnd: number) => {
    const len = zEnd - zStart;
    if (len < 6) return;
    const cz = (zStart + zEnd) * 0.5;
    for (const side of [-1, 1]) {
      // Raised beveled granite curb stone right at pavement edge
      curbStrips.push({
        x: roadCenterX + side * (halfRoadW + 0.35),
        y: 4.22,
        z: cz,
        w: 0.72,
        h: 0.42,
        d: len,
      });
      // Concrete pedestrian sidewalk behind curb
      sidewalkStrips.push({
        x: roadCenterX + side * (halfRoadW + 2.35),
        y: 4.18,
        z: cz,
        w: 3.3,
        h: 0.32,
        d: len,
      });
    }
  };

  const addRoadCurbsEW = (roadCenterZ: number, halfRoadW: number, xStart: number, xEnd: number) => {
    const len = xEnd - xStart;
    if (len < 6) return;
    const cx = (xStart + xEnd) * 0.5;
    for (const side of [-1, 1]) {
      curbStrips.push({
        x: cx,
        y: 4.22,
        z: roadCenterZ + side * (halfRoadW + 0.35),
        w: len,
        h: 0.42,
        d: 0.72,
      });
      sidewalkStrips.push({
        x: cx,
        y: 4.18,
        z: roadCenterZ + side * (halfRoadW + 2.35),
        w: len,
        h: 0.32,
        d: 3.3,
      });
    }
  };

  // Downtown N-S Boulevard curbs (segmented cleanly at intersections z=-12, z=275, z=415, z=520)
  addRoadCurbsNS(-95, 8.0, -295, -23);
  addRoadCurbsNS(-95, 8.0, 0, 265);
  addRoadCurbsNS(-95, 6.5, 286, 405);
  addRoadCurbsNS(-95, 6.5, 425, 510);
  addRoadCurbsNS(-95, 6.5, 530, 578);

  // Downtown Crosstown E-W Avenue curbs (segmented at x=-95)
  addRoadCurbsEW(-12, 8.0, -242, -106);
  addRoadCurbsEW(-12, 8.0, -84, 102);

  // Waterfront Promenade curb edge facing beach & park
  addRoadCurbsNS(118, 12.2, -310, 175);

  // Residential neighborhood street curbs
  addRoadCurbsEW(415, 6.0, -198, -104);
  addRoadCurbsEW(415, 6.0, -86, 26);
  addRoadCurbsEW(415, 6.0, 44, 88);

  addRoadCurbsEW(520, 6.0, -198, -104);
  addRoadCurbsEW(520, 6.0, -86, 26);
  addRoadCurbsEW(520, 6.0, 44, 88);

  addRoadCurbsNS(35, 6.0, 388, 406);
  addRoadCurbsNS(35, 6.0, 424, 511);
  addRoadCurbsNS(35, 6.0, 529, 548);

  addRoadCurbsEW(275, 5.5, -225, -105);

  const curbInst = new THREE.InstancedMesh(unitBox, curbMat, curbStrips.length);
  curbInst.receiveShadow = true;
  curbStrips.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.scale.set(c.w, c.h, c.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    curbInst.setMatrixAt(i, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  curbInst.computeBoundingSphere();

  const sidewalkInst = new THREE.InstancedMesh(unitBox, sidewalkMat, sidewalkStrips.length);
  sidewalkInst.receiveShadow = true;
  sidewalkStrips.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.scale.set(s.w, s.h, s.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    sidewalkInst.setMatrixAt(i, dummy.matrix);
  });
  sidewalkInst.instanceMatrix.needsUpdate = true;
  sidewalkInst.computeBoundingSphere();
  group.add(curbInst, sidewalkInst);

  // Crisp 3D painted zebra crosswalk stripes at major intersections
  const crosswalkCoords: [number, number, boolean][] = [
    // [cx, cz, isHorizontalRoad]
    [-95, -23.5, false],
    [-95, -0.5, false],
    [-106.5, -12, true],
    [-83.5, -12, true],
    [-95, -148, false],
    [-95, 112, false],
    [-95, 404.5, false],
    [-95, 425.5, false],
    [-95, 509.5, false],
    [-95, 530.5, false],
    [35, 404.5, false],
    [35, 509.5, false],
    [55, -12, true],
    [-188, -12, true],
  ];
  const stripesPerCrossing = 6;
  const crosswalkInst = new THREE.InstancedMesh(
    unitBox,
    crosswalkMat,
    crosswalkCoords.length * stripesPerCrossing,
  );
  let cwIdx = 0;
  for (const [cx, cz, horiz] of crosswalkCoords) {
    for (let s = 0; s < stripesPerCrossing; s++) {
      const off = (s - (stripesPerCrossing - 1) * 0.5) * 2.1;
      dummy.position.set(horiz ? cx : cx + off, 4.17, horiz ? cz + off : cz);
      dummy.scale.set(horiz ? 3.2 : 0.95, 0.05, horiz ? 0.95 : 3.2);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      crosswalkInst.setMatrixAt(cwIdx++, dummy.matrix);
    }
  }
  crosswalkInst.instanceMatrix.needsUpdate = true;
  crosswalkInst.computeBoundingSphere();
  group.add(crosswalkInst);

  // =========================================================================
  // 2. WORKING ANIMATED 3D CANTILEVERED TRAFFIC LIGHTS (Live Red / Amber / Green!)
  // =========================================================================
  const poleMetalMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.36, metalness: 0.78}),
  );
  const signalBoxMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x111827, roughness: 0.52, metalness: 0.35}),
  );

  // Separate materials for N-S phase vs E-W phase so intersections cycle realistically!
  const makeLensMat = (hex: number) =>
    trackMat(
      new THREE.MeshBasicMaterial({
        color: hex,
      }),
    );
  const nsRedMat = makeLensMat(0xff2233);
  const nsAmberMat = makeLensMat(0x2a1d06);
  const nsGreenMat = makeLensMat(0x062a14);

  const ewRedMat = makeLensMat(0x2a080c);
  const ewAmberMat = makeLensMat(0x2a1d06);
  const ewGreenMat = makeLensMat(0x10ff70);

  // Build cantilevered steel traffic signal pole geometry (+X is overhanging mast arm)
  const poleParts: THREE.BufferGeometry[] = [];
  const basePedestal = new THREE.CylinderGeometry(0.32, 0.42, 0.75, 8);
  basePedestal.translate(0, 0.38, 0);
  poleParts.push(basePedestal);
  const vertMast = new THREE.CylinderGeometry(0.15, 0.22, 7.6, 8);
  vertMast.translate(0, 4.1, 0);
  poleParts.push(vertMast);
  const horizArm = new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8);
  horizArm.rotateZ(-Math.PI / 2);
  horizArm.translate(3.1, 7.4, 0);
  poleParts.push(horizArm);
  const diagBrace = new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6);
  diagBrace.rotateZ(-Math.PI / 4);
  diagBrace.translate(1.0, 6.55, 0);
  poleParts.push(diagBrace);
  const trafficPoleGeo = mergeParts(poleParts);

  // Twin hanging black signal housings on the arm (at x=2.6 and x=5.2 along arm)
  const housingParts: THREE.BufferGeometry[] = [];
  for (const hx of [2.5, 5.1]) {
    const box = new THREE.BoxGeometry(0.56, 1.48, 0.44);
    box.translate(hx, 6.85, 0);
    housingParts.push(box);
    // Sun visors over each of the 3 lenses (both front & back faces for visibility from all angles)
    for (const ly of [7.26, 6.85, 6.44]) {
      const visor = new THREE.BoxGeometry(0.46, 0.08, 0.76);
      visor.translate(hx, ly + 0.14, 0);
      housingParts.push(visor);
    }
  }
  const trafficHousingGeo = mergeParts(housingParts);

  // Lens meshes positioned cleanly on both front & rear faces of the two housings
  const makeLensPairGeo = (localY: number) => {
    const parts: THREE.BufferGeometry[] = [];
    for (const hx of [2.5, 5.1]) {
      const lens = new THREE.CylinderGeometry(0.16, 0.16, 0.5, 10);
      lens.rotateX(Math.PI / 2);
      lens.translate(hx, localY, 0);
      parts.push(lens);
    }
    return mergeParts(parts);
  };
  const redLensGeo = makeLensPairGeo(7.26);
  const amberLensGeo = makeLensPairGeo(6.85);
  const greenLensGeo = makeLensPairGeo(6.44);

  interface SignalPlacement {
    x: number;
    z: number;
    rotY: number; // +X arm points into the road
    phase: 'ns' | 'ew';
  }
  const signalPlacements: SignalPlacement[] = [
    // Main Downtown Crossroads (-95, -12) — 4 full cantilevered signals!
    {x: -104.2, z: -22.5, rotY: 0, phase: 'ns'},
    {x: -85.8, z: -1.5, rotY: Math.PI, phase: 'ns'},
    {x: -85.8, z: -22.5, rotY: -Math.PI / 2, phase: 'ew'},
    {x: -104.2, z: -1.5, rotY: Math.PI / 2, phase: 'ew'},
    // North Downtown Boulevard (-95, -148)
    {x: -104.2, z: -156, rotY: 0, phase: 'ns'},
    {x: -85.8, z: -140, rotY: Math.PI, phase: 'ns'},
    // South Downtown Boulevard (-95, 112)
    {x: -104.2, z: 104, rotY: 0, phase: 'ns'},
    {x: -85.8, z: 120, rotY: Math.PI, phase: 'ns'},
    // Crosstown East (55, -12) & West (-188, -12)
    {x: 62, z: -22.2, rotY: -Math.PI / 2, phase: 'ew'},
    {x: 48, z: -1.8, rotY: Math.PI / 2, phase: 'ew'},
    {x: -180, z: -22.2, rotY: -Math.PI / 2, phase: 'ew'},
    {x: -196, z: -1.8, rotY: Math.PI / 2, phase: 'ew'},
    // Aurelia Palms Residential Gateway (-95, 415) & (-95, 520)
    {x: -103.2, z: 407, rotY: 0, phase: 'ns'},
    {x: -86.8, z: 423, rotY: Math.PI, phase: 'ns'},
    {x: -103.2, z: 512, rotY: 0, phase: 'ns'},
    {x: -86.8, z: 528, rotY: Math.PI, phase: 'ns'},
    // Coastal Estates Drive (35, 415)
    {x: 27.5, z: 407, rotY: 0, phase: 'ns'},
    {x: 42.5, z: 423, rotY: Math.PI, phase: 'ew'},
  ];

  const poleInst = new THREE.InstancedMesh(trafficPoleGeo, poleMetalMat, signalPlacements.length);
  const housingInst = new THREE.InstancedMesh(trafficHousingGeo, signalBoxMat, signalPlacements.length);
  const nsSignals = signalPlacements.filter((p) => p.phase === 'ns');
  const ewSignals = signalPlacements.filter((p) => p.phase === 'ew');

  const nsRedInst = new THREE.InstancedMesh(redLensGeo, nsRedMat, nsSignals.length);
  const nsAmberInst = new THREE.InstancedMesh(amberLensGeo, nsAmberMat, nsSignals.length);
  const nsGreenInst = new THREE.InstancedMesh(greenLensGeo, nsGreenMat, nsSignals.length);
  const ewRedInst = new THREE.InstancedMesh(redLensGeo, ewRedMat, ewSignals.length);
  const ewAmberInst = new THREE.InstancedMesh(amberLensGeo, ewAmberMat, ewSignals.length);
  const ewGreenInst = new THREE.InstancedMesh(greenLensGeo, ewGreenMat, ewSignals.length);

  let nsi = 0;
  let ewi = 0;
  signalPlacements.forEach((sig, i) => {
    dummy.position.set(sig.x, 4.18, sig.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, sig.rotY, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    housingInst.setMatrixAt(i, dummy.matrix);
    if (sig.phase === 'ns') {
      nsRedInst.setMatrixAt(nsi, dummy.matrix);
      nsAmberInst.setMatrixAt(nsi, dummy.matrix);
      nsGreenInst.setMatrixAt(nsi, dummy.matrix);
      nsi++;
    } else {
      ewRedInst.setMatrixAt(ewi, dummy.matrix);
      ewAmberInst.setMatrixAt(ewi, dummy.matrix);
      ewGreenInst.setMatrixAt(ewi, dummy.matrix);
      ewi++;
    }
  });
  for (const inst of [
    poleInst,
    housingInst,
    nsRedInst,
    nsAmberInst,
    nsGreenInst,
    ewRedInst,
    ewAmberInst,
    ewGreenInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // =========================================================================
  // 3. BESPOKE 3D SUBURBAN & LUXURY COASTAL HOMES + BACKYARD SWIMMING POOLS
  // =========================================================================
  interface HomeLot {
    x: number;
    y: number;
    z: number;
    rotY: number; // +Z faces the street!
    twoStory: boolean;
    hasPool: boolean;
    wallHex: number;
    roofHex: number;
    accentHex: number;
  }

  const wallPalette = [
    0xfaf5eb, // Sunlit coastal ivory
    0xf3e5d0, // Warm Mediterranean stucco
    0xe6eff4, // Crisp ocean mist
    0xfce8dc, // Soft Miami coral cream
    0xe5f0e8, // Pastel coastal sage
    0xf8fafc, // Modern gallery white
    0xf5ebd6, // California sand
  ];
  const roofPalette = [
    0xb85234, // Terracotta clay tile
    0x3b4858, // Coastal charcoal slate
    0x7c4a32, // Warm cedar shingle
    0x4c5c6b, // Weathered blue-grey slate
    0xc4603e, // Spanish mission clay
  ];
  const accentPalette = [0x0ea5e9, 0xf43f5e, 0xf59e0b, 0x10b981, 0x6366f1];

  const homeLots: HomeLot[] = [];
  const tryAddHome = (x: number, y: number, z: number, rotY: number, poolChance = 0.68) => {
    if (!isClear(x, z, 14)) return;
    // Keep Pacifica Airport apron clear
    if (x < -218 && z > 105) return;
    // Keep away from main boulevard pavements
    if (Math.abs(x + 95) < 19 && z < 560) return;
    if (Math.abs(x - 35) < 18 && z > 375 && z < 555) return;
    homeLots.push({
      x,
      y,
      z,
      rotY,
      twoStory: rng() > 0.38,
      hasPool: rng() < poolChance,
      wallHex: wallPalette[Math.floor(rng() * wallPalette.length)],
      roofHex: roofPalette[Math.floor(rng() * roofPalette.length)],
      accentHex: accentPalette[Math.floor(rng() * accentPalette.length)],
    });
  };

  // Neighborhood A: Aurelia Palms Estates (South Mainland — neatly lined along Palm Crest Way z=415 & Sunset Pool Blvd z=520)
  const palmCrestX = [-188, -160, -132, -62, -34, -6, 66];
  for (const hx of palmCrestX) {
    // North side of Palm Crest Way (faces +Z south toward street)
    tryAddHome(hx, 4.0, 392, 0, 0.72);
    // South side of Palm Crest Way (faces -Z north toward street)
    tryAddHome(hx, 4.0, 440, Math.PI, 0.75);
    // North side of Sunset Pool Blvd (faces +Z south toward street)
    tryAddHome(hx, 4.0, 496, 0, 0.78);
    // South side of Sunset Pool Blvd (faces -Z north toward street)
    tryAddHome(hx, 4.0, 545, Math.PI, 0.85);
  }

  // Neighborhood B: Midtown West Bungalows (along Bungalow Lane z=275)
  for (const hx of [-202, -174, -146, -118]) {
    tryAddHome(hx, 4.0, 253, 0, 0.65);
    tryAddHome(hx, 4.0, 298, Math.PI, 0.65);
  }

  // Neighborhood C: Luxury Waterfront Estates on Emerald Key & Palm Cape
  const islandHomes: [number, number, number, number][] = [
    [618, 6.0, -96, Math.PI * 0.35],
    [612, 6.0, -12, Math.PI * 0.5],
    [742, 6.0, -92, -Math.PI * 0.42],
    [748, 6.0, -14, -Math.PI * 0.55],
    [678, 6.0, 102, Math.PI],
    [712, 6.0, 92, Math.PI * 0.85],
    [1648, 6.2, -1390, Math.PI * 0.45],
    [1792, 6.2, -1385, -Math.PI * 0.45],
    [1665, 6.2, -1475, Math.PI * 0.2],
    [1775, 6.2, -1475, -Math.PI * 0.2],
  ];
  for (const [hx, hy, hz, rot] of islandHomes) {
    tryAddHome(hx, hy, hz, rot, 1.0);
  }

  // Build crisp multi-part 3D house geometries (origin = center of lot at ground y = 0, +Z = street front)
  const buildHouseGeos = () => {
    // 1) Main house stucco body + attached garage + porch columns (merged into 1 wall geometry)
    const wallParts: THREE.BufferGeometry[] = [];
    const mainBody = new THREE.BoxGeometry(10.6, 5.4, 7.6);
    mainBody.translate(-1.4, 2.7, 1.2);
    wallParts.push(mainBody);

    // Attached 2-car garage wing on right (+X)
    const garage = new THREE.BoxGeometry(5.6, 3.6, 6.4);
    garage.translate(6.1, 1.8, 2.1);
    wallParts.push(garage);

    // Front entry porch pillars + porch slab
    const porchFloor = new THREE.BoxGeometry(4.4, 0.35, 2.2);
    porchFloor.translate(-1.4, 0.18, 6.0);
    wallParts.push(porchFloor);
    for (const px of [-3.3, 0.5]) {
      const col = new THREE.BoxGeometry(0.32, 3.1, 0.32);
      col.translate(px, 1.8, 6.85);
      wallParts.push(col);
    }
    const houseWallsGeo = mergeParts(wallParts);

    // Optional upper second-story volume for 2-story homes
    const upperWallGeo = trackGeo(new THREE.BoxGeometry(8.8, 3.3, 6.4));
    upperWallGeo.translate(-1.4, 7.0, 1.0);

    // 2) Sculpted 3D Pitched Hip Roof + Garage Roof + Front Porch Overhang Roof
    const roofParts: THREE.BufferGeometry[] = [];
    const mainRoof = new THREE.ConeGeometry(8.6, 3.2, 4);
    mainRoof.rotateY(Math.PI / 4);
    mainRoof.scale(1.06, 1.0, 0.78);
    mainRoof.translate(-1.4, 7.0, 1.2);
    roofParts.push(mainRoof);

    const garageRoof = new THREE.ConeGeometry(4.8, 1.9, 4);
    garageRoof.rotateY(Math.PI / 4);
    garageRoof.scale(0.96, 1.0, 1.05);
    garageRoof.translate(6.1, 4.55, 2.1);
    roofParts.push(garageRoof);

    const porchRoof = new THREE.BoxGeometry(4.8, 0.28, 2.5);
    porchRoof.translate(-1.4, 3.42, 6.1);
    roofParts.push(porchRoof);
    const roof1StoryGeo = mergeParts(roofParts);

    // 2-story elevated roof
    const roof2Parts: THREE.BufferGeometry[] = [];
    const upperRoof = new THREE.ConeGeometry(7.2, 2.9, 4);
    upperRoof.rotateY(Math.PI / 4);
    upperRoof.scale(1.04, 1.0, 0.8);
    upperRoof.translate(-1.4, 10.05, 1.0);
    roof2Parts.push(upperRoof);

    const lowerEave = new THREE.BoxGeometry(11.3, 0.36, 8.2);
    lowerEave.translate(-1.4, 5.45, 1.2);
    roof2Parts.push(lowerEave);

    const garageRoof2 = new THREE.ConeGeometry(4.8, 1.9, 4);
    garageRoof2.rotateY(Math.PI / 4);
    garageRoof2.scale(0.96, 1.0, 1.05);
    garageRoof2.translate(6.1, 4.55, 2.1);
    roof2Parts.push(garageRoof2);

    const porchRoof2 = new THREE.BoxGeometry(4.8, 0.28, 2.5);
    porchRoof2.translate(-1.4, 3.42, 6.1);
    roof2Parts.push(porchRoof2);
    const roof2StoryGeo = mergeParts(roof2Parts);

    // 3) Dark reflective windows, paneled garage door, front door & brick chimney
    const trimParts: THREE.BufferGeometry[] = [];
    // Garage sectional door
    const gDoor = new THREE.BoxGeometry(4.3, 2.5, 0.22);
    gDoor.translate(6.1, 1.32, 5.34);
    trimParts.push(gDoor);
    // Front wooden door
    const fDoor = new THREE.BoxGeometry(1.15, 2.35, 0.22);
    fDoor.translate(-1.4, 1.35, 5.04);
    trimParts.push(fDoor);
    // Front & rear & side windows
    const winCoords: [number, number, number, number, number, number][] = [
      [-4.6, 2.8, 5.04, 1.8, 1.5, 0.2],
      [1.8, 2.8, 5.04, 1.8, 1.5, 0.2],
      [-4.2, 2.8, -2.64, 2.2, 1.6, 0.2],
      [1.2, 2.8, -2.64, 2.6, 1.8, 0.2], // Backyard patio sliding glass door!
      [-6.74, 2.8, 1.2, 0.2, 1.5, 2.2],
      // Upper floor windows (still cleanly tucked inside roof for 1-story or exposed for 2-story)
      [-4.0, 6.8, 4.24, 1.6, 1.4, 0.2],
      [-1.4, 6.8, 4.24, 1.6, 1.4, 0.2],
      [1.2, 6.8, 4.24, 1.6, 1.4, 0.2],
    ];
    for (const [wx, wy, wz, ww, wh, wd] of winCoords) {
      const w = new THREE.BoxGeometry(ww, wh, wd);
      w.translate(wx, wy, wz);
      trimParts.push(w);
    }
    const houseWindowsGeo = mergeParts(trimParts);

    // 4) Brick chimney
    const chimneyGeo = trackGeo(new THREE.BoxGeometry(1.05, 3.2, 1.05));
    chimneyGeo.translate(-5.2, 7.6, -0.4);

    // 5) Backyard white privacy fence (left, right, and rear yard walls)
    const fenceParts: THREE.BufferGeometry[] = [];
    const fBack = new THREE.BoxGeometry(22.4, 1.65, 0.26);
    fBack.translate(0, 0.85, -10.8);
    fenceParts.push(fBack);
    const fLeft = new THREE.BoxGeometry(0.26, 1.65, 14.2);
    fLeft.translate(-11.1, 0.85, -3.8);
    fenceParts.push(fLeft);
    const fRight = new THREE.BoxGeometry(0.26, 1.65, 14.2);
    fRight.translate(11.1, 0.85, -3.8);
    fenceParts.push(fRight);
    const fenceGeo = mergeParts(fenceParts);

    // 6) Driveway apron from garage to curb (+Z)
    const driveGeo = trackGeo(new THREE.BoxGeometry(5.2, 0.16, 6.8));
    driveGeo.translate(6.1, 0.18, 8.5);

    // 7) Lush front & backyard lawn parcel
    const lawnGeo = trackGeo(new THREE.BoxGeometry(22.8, 0.14, 22.8));
    lawnGeo.translate(0, 0.08, 0.5);

    return {
      houseWallsGeo,
      upperWallGeo,
      roof1StoryGeo,
      roof2StoryGeo,
      houseWindowsGeo,
      chimneyGeo,
      fenceGeo,
      driveGeo,
      lawnGeo,
    };
  };

  const hGeos = buildHouseGeos();
  const houseWallMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.74, metalness: 0.04}),
  );
  const houseRoofMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.82, metalness: 0.06}),
  );
  const houseWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x102840,
      emissive: 0xffe4b5,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.78,
    }),
  );
  const chimneyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x8c3f2f, roughness: 0.88, metalness: 0.04}),
  );

  const twoStoryLots = homeLots.filter((h) => h.twoStory);
  const oneStoryLots = homeLots.filter((h) => !h.twoStory);

  const wallInst = new THREE.InstancedMesh(hGeos.houseWallsGeo, houseWallMat, homeLots.length);
  const upperWallInst = new THREE.InstancedMesh(
    hGeos.upperWallGeo,
    houseWallMat,
    Math.max(1, twoStoryLots.length),
  );
  const roof1Inst = new THREE.InstancedMesh(
    hGeos.roof1StoryGeo,
    houseRoofMat,
    Math.max(1, oneStoryLots.length),
  );
  const roof2Inst = new THREE.InstancedMesh(
    hGeos.roof2StoryGeo,
    houseRoofMat,
    Math.max(1, twoStoryLots.length),
  );
  const winInst = new THREE.InstancedMesh(hGeos.houseWindowsGeo, houseWindowMat, homeLots.length);
  const chimneyInst = new THREE.InstancedMesh(hGeos.chimneyGeo, chimneyMat, homeLots.length);
  const fenceInst = new THREE.InstancedMesh(hGeos.fenceGeo, fenceMat, homeLots.length);
  const driveInst = new THREE.InstancedMesh(hGeos.driveGeo, drivewayMat, homeLots.length);
  const lawnInst = new THREE.InstancedMesh(hGeos.lawnGeo, lawnMat, homeLots.length);

  wallInst.castShadow = true;
  wallInst.receiveShadow = true;
  upperWallInst.castShadow = true;
  roof1Inst.castShadow = true;
  roof2Inst.castShadow = true;
  lawnInst.receiveShadow = true;

  let r1i = 0;
  let r2i = 0;
  homeLots.forEach((h, i) => {
    dummy.position.set(h.x, h.y, h.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, h.rotY, 0);
    dummy.updateMatrix();

    wallInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(h.wallHex);
    wallInst.setColorAt(i, colorTmp);

    winInst.setMatrixAt(i, dummy.matrix);
    chimneyInst.setMatrixAt(i, dummy.matrix);
    fenceInst.setMatrixAt(i, dummy.matrix);
    driveInst.setMatrixAt(i, dummy.matrix);
    lawnInst.setMatrixAt(i, dummy.matrix);

    if (h.twoStory) {
      upperWallInst.setMatrixAt(r2i, dummy.matrix);
      upperWallInst.setColorAt(r2i, colorTmp);
      roof2Inst.setMatrixAt(r2i, dummy.matrix);
      colorTmp.setHex(h.roofHex);
      roof2Inst.setColorAt(r2i, colorTmp);
      r2i++;
    } else {
      roof1Inst.setMatrixAt(r1i, dummy.matrix);
      colorTmp.setHex(h.roofHex);
      roof1Inst.setColorAt(r1i, colorTmp);
      r1i++;
    }

    // Solid collider for the house volume
    const houseH = h.twoStory ? 11.2 : 8.4;
    colliders.push({
      cx: h.x,
      cy: h.y + houseH * 0.5,
      cz: h.z,
      hx: 8.2,
      hy: houseH * 0.5,
      hz: 5.5,
    });
  });

  upperWallInst.count = r2i;
  roof2Inst.count = r2i;
  roof1Inst.count = r1i;

  for (const inst of [
    wallInst,
    upperWallInst,
    roof1Inst,
    roof2Inst,
    winInst,
    chimneyInst,
    fenceInst,
    driveInst,
    lawnInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // =========================================================================
  // 4. STUNNING 3D RECESSED SWIMMING POOLS (Coping Decks, Shimmering Water,
  //    Diving Boards, Poolside Loungers & Sun Umbrellas)
  // =========================================================================
  // Pool geometry built around local origin (y = 0 on backyard ground)
  const deckParts: THREE.BufferGeometry[] = [];
  // 4 raised travertine coping stone ledges creating a true 3D recessed cavity!
  const ledgeN = new THREE.BoxGeometry(9.2, 0.55, 1.0);
  ledgeN.translate(0, 0.28, -2.55);
  const ledgeS = new THREE.BoxGeometry(9.2, 0.55, 1.0);
  ledgeS.translate(0, 0.28, 2.55);
  const ledgeW = new THREE.BoxGeometry(1.1, 0.55, 4.1);
  ledgeW.translate(-4.05, 0.28, 0);
  const ledgeE = new THREE.BoxGeometry(1.1, 0.55, 4.1);
  ledgeE.translate(4.05, 0.28, 0);
  // Patio sun-lounger terrace extension on west end
  const patioPad = new THREE.BoxGeometry(3.2, 0.28, 6.1);
  patioPad.translate(-5.8, 0.14, 0);
  deckParts.push(ledgeN, ledgeS, ledgeW, ledgeE, patioPad);
  const poolDeckGeo = mergeParts(deckParts);

  // Recessed tiled inner basin walls & pool floor + diving board + twin sun loungers
  const poolBasinGeo = trackGeo(new THREE.BoxGeometry(7.05, 0.18, 4.1));
  poolBasinGeo.translate(0, 0.15, 0);

  const poolWaterGeo = trackGeo(new THREE.BoxGeometry(7.0, 0.22, 4.05));
  poolWaterGeo.translate(0, 0.36, 0);

  // Diving board + stainless steel ladder rails + twin white sun lounger frames
  const poolPropParts: THREE.BufferGeometry[] = [];
  const divBase = new THREE.BoxGeometry(0.5, 0.36, 0.45);
  divBase.translate(4.1, 0.72, 0);
  const divBoard = new THREE.BoxGeometry(1.75, 0.08, 0.5);
  divBoard.translate(3.55, 0.92, 0);
  poolPropParts.push(divBase, divBoard);
  for (const lz of [-1.25, 1.25]) {
    const loungerBase = new THREE.BoxGeometry(1.9, 0.28, 0.78);
    loungerBase.translate(-5.8, 0.42, lz);
    const loungerBack = new THREE.BoxGeometry(0.7, 0.55, 0.78);
    loungerBack.rotateZ(-0.55);
    loungerBack.translate(-6.55, 0.65, lz);
    poolPropParts.push(loungerBase, loungerBack);
  }
  const poolPropsGeo = mergeParts(poolPropParts);

  const poolUmbrellaGeo = trackGeo(new THREE.ConeGeometry(1.55, 0.75, 8));
  poolUmbrellaGeo.translate(-5.8, 2.35, 0);
  const poolUmbPoleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6));
  poolUmbPoleGeo.translate(-5.8, 1.2, 0);

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xefe7d8, roughness: 0.72, metalness: 0.06}),
  );
  const poolTileMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x0369a1, roughness: 0.35, metalness: 0.25}),
  );
  const poolWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const poolUmbrellaMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.62, metalness: 0.04}),
  );

  interface PoolPlacement {
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    umbHex: number;
  }
  const poolPlacements: PoolPlacement[] = [];

  for (const h of homeLots) {
    if (!h.hasPool) continue;
    // Place pool neatly inside the fenced backyard (-Z behind the house!)
    const cosR = Math.cos(h.rotY);
    const sinR = Math.sin(h.rotY);
    const localX = 1.2;
    const localZ = -6.7;
    const wx = h.x + localX * cosR + localZ * sinR;
    const wz = h.z - localX * sinR + localZ * cosR;
    poolPlacements.push({
      x: wx,
      y: h.y,
      z: wz,
      rotY: h.rotY,
      scale: 1.0,
      umbHex: h.accentHex,
    });
  }
  // Plus 2 GRAND RESORT INFINITY POOLS at Emerald Key Resort & Palm Cape!
  poolPlacements.push(
    {x: 685, y: 6.1, z: -128, rotY: 0, scale: 2.35, umbHex: 0xf43f5e},
    {x: 1720, y: 6.3, z: -1350, rotY: Math.PI / 2, scale: 2.2, umbHex: 0x0ea5e9},
  );

  const poolDeckInst = new THREE.InstancedMesh(poolDeckGeo, travertineMat, poolPlacements.length);
  const poolBasinInst = new THREE.InstancedMesh(poolBasinGeo, poolTileMat, poolPlacements.length);
  const poolWaterInst = new THREE.InstancedMesh(poolWaterGeo, poolWaterMat, poolPlacements.length);
  const poolPropsInst = new THREE.InstancedMesh(poolPropsGeo, fenceMat, poolPlacements.length);
  const poolUmbInst = new THREE.InstancedMesh(poolUmbrellaGeo, poolUmbrellaMat, poolPlacements.length);
  const poolUmbPoleInst = new THREE.InstancedMesh(poolUmbPoleGeo, poleMetalMat, poolPlacements.length);

  poolPlacements.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.setScalar(p.scale);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.updateMatrix();
    poolDeckInst.setMatrixAt(i, dummy.matrix);
    poolBasinInst.setMatrixAt(i, dummy.matrix);
    poolWaterInst.setMatrixAt(i, dummy.matrix);
    poolPropsInst.setMatrixAt(i, dummy.matrix);
    poolUmbInst.setMatrixAt(i, dummy.matrix);
    poolUmbPoleInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(p.umbHex);
    poolUmbInst.setColorAt(i, colorTmp);
  });

  for (const inst of [
    poolDeckInst,
    poolBasinInst,
    poolWaterInst,
    poolPropsInst,
    poolUmbInst,
    poolUmbPoleInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // =========================================================================
  // 5. ICONIC 3D STREET FURNITURE: FIRE HYDRANTS & ROADSIDE MAILBOXES
  // =========================================================================
  // Sculpted 3D Fire Hydrant (base flange + fluted barrel + side nozzles + domed bonnet cap)
  const hydrantRedParts: THREE.BufferGeometry[] = [];
  const hFlange = new THREE.CylinderGeometry(0.28, 0.34, 0.16, 8);
  hFlange.translate(0, 0.08, 0);
  const hBarrel = new THREE.CylinderGeometry(0.22, 0.24, 0.92, 10);
  hBarrel.translate(0, 0.58, 0);
  const hBonnet = new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
  hBonnet.translate(0, 1.02, 0);
  const hTopNut = new THREE.CylinderGeometry(0.08, 0.1, 0.14, 6);
  hTopNut.translate(0, 1.26, 0);
  hydrantRedParts.push(hFlange, hBarrel, hBonnet, hTopNut);
  const hydrantRedGeo = mergeParts(hydrantRedParts);

  const hydrantCapParts: THREE.BufferGeometry[] = [];
  const sideNozzle = new THREE.CylinderGeometry(0.09, 0.09, 0.64, 8);
  sideNozzle.rotateZ(Math.PI / 2);
  sideNozzle.translate(0, 0.78, 0);
  const frontNozzle = new THREE.CylinderGeometry(0.11, 0.11, 0.32, 8);
  frontNozzle.rotateX(Math.PI / 2);
  frontNozzle.translate(0, 0.72, 0.18);
  hydrantCapParts.push(sideNozzle, frontNozzle);
  const hydrantSilverGeo = mergeParts(hydrantCapParts);

  const hydrantRedMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.32, metalness: 0.38}),
  );
  const hydrantSilverMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xdbe4ee, roughness: 0.28, metalness: 0.82}),
  );

  const hydrantPositions: [number, number, number][] = [];
  // Line Downtown N-S Boulevard & Crosstown Avenue curbs
  for (let z = -260; z <= 540; z += 46) {
    if (Math.abs(z + 12) < 18 || Math.abs(z - 415) < 14 || Math.abs(z - 520) < 14) continue;
    hydrantPositions.push([z % 92 === 0 ? -104.0 : -86.0, 4.35, z]);
  }
  for (let x = -225; x <= 90; x += 44) {
    if (Math.abs(x + 95) < 18) continue;
    hydrantPositions.push([x, 4.35, x % 88 === 0 ? -21.2 : -2.8]);
  }
  // Line Waterfront Promenade & Residential Streets
  for (let z = -260; z <= 140; z += 58) {
    hydrantPositions.push([105.6, 4.35, z]);
  }
  for (const x of [-178, -124, -48, 12, 74]) {
    hydrantPositions.push([x, 4.35, 408.2], [x, 4.35, 513.2]);
  }

  const hydrantRedInst = new THREE.InstancedMesh(
    hydrantRedGeo,
    hydrantRedMat,
    hydrantPositions.length,
  );
  const hydrantSilverInst = new THREE.InstancedMesh(
    hydrantSilverGeo,
    hydrantSilverMat,
    hydrantPositions.length,
  );
  hydrantPositions.forEach(([hx, hy, hz], i) => {
    dummy.position.set(hx, hy, hz);
    dummy.scale.set(1.25, 1.25, 1.25); // Slightly heroic scale so clearly legible from VTOL flyovers!
    dummy.rotation.set(0, (i % 4) * (Math.PI / 2), 0);
    dummy.updateMatrix();
    hydrantRedInst.setMatrixAt(i, dummy.matrix);
    hydrantSilverInst.setMatrixAt(i, dummy.matrix);
  });
  hydrantRedInst.instanceMatrix.needsUpdate = true;
  hydrantRedInst.computeBoundingSphere();
  hydrantSilverInst.instanceMatrix.needsUpdate = true;
  hydrantSilverInst.computeBoundingSphere();
  group.add(hydrantRedInst, hydrantSilverInst);

  // Sculpted 3D Roadside Mailboxes (post + curved arched mailbox barrel + raised red flag!)
  const mbBodyParts: THREE.BufferGeometry[] = [];
  const mbPost = new THREE.BoxGeometry(0.14, 1.25, 0.14);
  mbPost.translate(0, 0.62, 0);
  const mbArm = new THREE.BoxGeometry(0.16, 0.1, 0.42);
  mbArm.translate(0, 1.22, 0.1);
  const mbBox = new THREE.BoxGeometry(0.32, 0.24, 0.64);
  mbBox.translate(0, 1.38, 0.12);
  const mbArch = new THREE.CylinderGeometry(0.16, 0.16, 0.64, 10, 1, false, 0, Math.PI);
  mbArch.rotateZ(Math.PI / 2);
  mbArch.rotateY(Math.PI / 2);
  mbArch.translate(0, 1.5, 0.12);
  mbBodyParts.push(mbPost, mbArm, mbBox, mbArch);
  const mailboxBodyGeo = mergeParts(mbBodyParts);

  const mbFlagGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.26, 0.12));
  mbFlagGeo.translate(0.19, 1.56, 0.22);

  const mailboxMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.38, metalness: 0.65}),
  );
  const mailboxFlagMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.4, metalness: 0.15}),
  );

  const mailboxBodyInst = new THREE.InstancedMesh(mailboxBodyGeo, mailboxMat, homeLots.length);
  const mailboxFlagInst = new THREE.InstancedMesh(mbFlagGeo, mailboxFlagMat, homeLots.length);
  homeLots.forEach((h, i) => {
    // Position mailbox neatly at the curb corner of each home's concrete driveway!
    const cosR = Math.cos(h.rotY);
    const sinR = Math.sin(h.rotY);
    const localX = 9.2;
    const localZ = 11.4;
    const mx = h.x + localX * cosR + localZ * sinR;
    const mz = h.z - localX * sinR + localZ * cosR;

    dummy.position.set(mx, h.y + 0.18, mz);
    dummy.scale.set(1.3, 1.3, 1.3);
    dummy.rotation.set(0, h.rotY, 0);
    dummy.updateMatrix();
    mailboxBodyInst.setMatrixAt(i, dummy.matrix);
    mailboxFlagInst.setMatrixAt(i, dummy.matrix);
  });
  mailboxBodyInst.instanceMatrix.needsUpdate = true;
  mailboxBodyInst.computeBoundingSphere();
  mailboxFlagInst.instanceMatrix.needsUpdate = true;
  mailboxFlagInst.computeBoundingSphere();
  group.add(mailboxBodyInst, mailboxFlagInst);

  // =========================================================================
  // LIVE ANIMATION LOOP (Traffic Light Phases + Swimming Pool Water Shimmer)
  // =========================================================================
  const colorRedOn = new THREE.Color(0xff2638);
  const colorRedOff = new THREE.Color(0x2a080d);
  const colorAmberOn = new THREE.Color(0xffb81c);
  const colorAmberOff = new THREE.Color(0x291d05);
  const colorGreenOn = new THREE.Color(0x14ff72);
  const colorGreenOff = new THREE.Color(0x062a16);

  let lastPhaseIdx = -1;

  const update = (_dt: number, elapsed: number) => {
    // Realistic 14-second intersection signal cycle:
    // 0..5.2s: N-S GREEN / E-W RED
    // 5.2..6.8s: N-S AMBER / E-W RED
    // 6.8..7.2s: ALL RED clearance
    // 7.2..12.4s: N-S RED / E-W GREEN
    // 12.4..13.8s: N-S RED / E-W AMBER
    // 13.8..14.0s: ALL RED clearance
    const t = elapsed % 14.0;
    const phaseIdx =
      t < 5.2 ? 0 : t < 6.8 ? 1 : t < 7.2 ? 2 : t < 12.4 ? 3 : t < 13.8 ? 4 : 5;

    if (phaseIdx !== lastPhaseIdx) {
      lastPhaseIdx = phaseIdx;
      nsGreenMat.color.copy(phaseIdx === 0 ? colorGreenOn : colorGreenOff);
      nsAmberMat.color.copy(phaseIdx === 1 ? colorAmberOn : colorAmberOff);
      nsRedMat.color.copy(phaseIdx >= 2 ? colorRedOn : colorRedOff);

      ewGreenMat.color.copy(phaseIdx === 3 ? colorGreenOn : colorGreenOff);
      ewAmberMat.color.copy(phaseIdx === 4 ? colorAmberOn : colorAmberOff);
      ewRedMat.color.copy(phaseIdx <= 2 || phaseIdx === 5 ? colorRedOn : colorRedOff);
    }

    // Subtle sunlit crystal shimmer on all 3D swimming pools
    poolWaterMat.emissiveIntensity = 0.48 + Math.sin(elapsed * 2.4) * 0.14;
  };

  const setQuality = (q: GraphicsQuality) => {
    const showMicro = q !== 'low';
    hydrantRedInst.visible = showMicro;
    hydrantSilverInst.visible = showMicro;
    mailboxBodyInst.visible = showMicro;
    mailboxFlagInst.visible = showMicro;
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {update, setQuality, dispose};
}
