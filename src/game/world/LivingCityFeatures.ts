import * as THREE from 'three';
import type {GraphicsQuality} from '../types';
import type {ProceduralTexturePack} from './ProceduralTextures';
import type {StaticBoxCollider} from './CoastalCityWorld';

export interface LivingCityHandle {
  group: THREE.Group;
  setQuality: (q: GraphicsQuality) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface PedestrianAgent {
  mode: 'line' | 'loop';
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y: number;
  t: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  scale: number;
}

interface KiteAgent {
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  baseAlt: number;
  stringLen: number;
  phase: number;
  speed: number;
  group: THREE.Group;
  stringLine: THREE.Line;
  tailSegments: THREE.Mesh[];
}

interface JetskiRacer {
  root: THREE.Group;
  riderGroup: THREE.Group;
  roosterTail: THREE.Mesh;
  wakePlane: THREE.Mesh;
  progress: number; // 0..1 around closed CatmullRom race circuit
  baseSpeed: number;
  laneOffset: number;
  surgePhase: number;
  hopPhase: number;
  prevYaw: number;
  currentBank: number;
}

interface SeagullAgent {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  alt: number;
  angle: number;
  speed: number;
  flapPhase: number;
  flapSpeed: number;
}

interface BalloonAgent {
  group: THREE.Group;
  burnerGlow: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  driftR: number;
  phase: number;
  speed: number;
}

/**
 * Vibrant Living-City & Coastal Action Subsystem for SKYLINE ZERO:
 * - 240+ animated pedestrians strolling along the boardwalk, beach, downtown sidewalks & parks
 * - Colorful beach umbrellas, towels, wooden lifeguard towers & boardwalk cafes
 * - 22 soaring vibrant stunt kites with fluttering ribbon tails & anchored strings
 * - Live 8-racer Aurelia Bay Jetski GP with floating Start/Finish arch, 14 marked lap buoys & spectator yachts
 * - Rotating Aurelia Sky Wheel coastal pier Ferris wheel with 16 self-leveling gondolas
 * - Animated waterfront park fountains, 28 flapping seagulls & 5 colorful hot-air balloons
 */
export function createLivingCityFeatures(
  parentGroup: THREE.Group,
  textures: ProceduralTexturePack,
  colliders: StaticBoxCollider[],
): LivingCityHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_living_city';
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

  // Deterministic PRNG for clean repeatable layout
  let seed = 44291;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Pre-allocated zero-GC math helpers
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const vPos = new THREE.Vector3();
  const vTan = new THREE.Vector3();
  const vSide = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);

  // ============================================================================
  // 1. 240+ ANIMATED PEDESTRIANS (Boardwalk, Beach, Downtown Sidewalks, Marina & Parks)
  // ============================================================================
  const pedAgents: PedestrianAgent[] = [];

  // Boardwalk Promenade walkers (coastal seawall x = 154..162, y = 4.42)
  for (let i = 0; i < 82; i++) {
    const laneX = 154.5 + rng() * 6.8;
    const zStart = -660 + rng() * 880;
    const span = 55 + rng() * 140;
    pedAgents.push({
      mode: 'line',
      x0: laneX,
      z0: zStart,
      x1: laneX + (rng() - 0.5) * 1.6,
      z1: Math.min(260, zStart + span),
      y: 4.42,
      t: rng(),
      dir: rng() > 0.5 ? 1 : -1,
      speed: 1.55 + rng() * 1.45,
      phase: rng() * Math.PI * 2,
      scale: 0.9 + rng() * 0.22,
    });
  }

  // Waterfront Park & Plaza strollers (x = 108..128, z = -420..160, y = 4.2)
  for (let i = 0; i < 48; i++) {
    const px = 109 + rng() * 18;
    const pz = -410 + rng() * 550;
    pedAgents.push({
      mode: 'line',
      x0: px,
      z0: pz,
      x1: px + (rng() - 0.5) * 12,
      z1: pz + (rng() - 0.5) * 85,
      y: 4.2,
      t: rng(),
      dir: rng() > 0.5 ? 1 : -1,
      speed: 1.3 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
      scale: 0.92 + rng() * 0.2,
    });
  }

  // Golden Beach joggers & shoreline walkers (x = 172..193, z = -520..220, y = 1.65)
  for (let i = 0; i < 54; i++) {
    const bx = 174 + rng() * 18;
    const bz = -500 + rng() * 680;
    const isJogger = i % 3 === 0;
    pedAgents.push({
      mode: 'line',
      x0: bx,
      z0: bz,
      x1: bx + (rng() - 0.5) * 3.5,
      z1: Math.min(230, bz + 40 + rng() * 110),
      y: 1.55 + Math.max(0, (192 - bx) * 0.04),
      t: rng(),
      dir: rng() > 0.5 ? 1 : -1,
      speed: isJogger ? 3.2 + rng() * 1.1 : 1.35 + rng() * 0.9,
      phase: rng() * Math.PI * 2,
      scale: 0.9 + rng() * 0.2,
    });
  }

  // Downtown Sidewalk & Avenue commuters (y = 4.02)
  const sidewalkAvenues: [number, number, number, number][] = [
    [-20, -290, -20, 140],
    [42, -290, 42, 140],
    [82, -280, 82, 160],
    [-110, -240, -110, 120],
    [-160, -80, 100, -80],
    [-160, 40, 100, 40],
  ];
  for (let i = 0; i < 56; i++) {
    const [ax0, az0, ax1, az1] = sidewalkAvenues[i % sidewalkAvenues.length];
    const sideOffset = (i % 2 === 0 ? 1 : -1) * (5.5 + rng() * 2.2);
    const isZ = Math.abs(ax1 - ax0) < 1;
    pedAgents.push({
      mode: 'line',
      x0: ax0 + (isZ ? sideOffset : 0),
      z0: az0 + (isZ ? 0 : sideOffset),
      x1: ax1 + (isZ ? sideOffset : 0),
      z1: az1 + (isZ ? 0 : sideOffset),
      y: 4.02,
      t: rng(),
      dir: rng() > 0.5 ? 1 : -1,
      speed: 1.6 + rng() * 1.25,
      phase: rng() * Math.PI * 2,
      scale: 0.92 + rng() * 0.18,
    });
  }

  // Multi-part stylized realistic pedestrians (legs + torso shirt + head)
  const pedLegsGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.85, 6));
  pedLegsGeo.translate(0, 0.425, 0);
  const pedTorsoGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 7));
  pedTorsoGeo.translate(0, 1.18, 0);
  const pedHeadGeo = trackGeo(new THREE.SphereGeometry(0.19, 8, 6));
  pedHeadGeo.translate(0, 1.72, 0);

  const pedLegsMat = trackMat(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.85}));
  const pedTorsoMat = trackMat(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.72}));
  const pedHeadMat = trackMat(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.68}));

  const pedCount = pedAgents.length;
  const pedLegsInst = new THREE.InstancedMesh(pedLegsGeo, pedLegsMat, pedCount);
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, pedTorsoMat, pedCount);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedHeadMat, pedCount);
  pedLegsInst.frustumCulled = false;
  pedTorsoInst.frustumCulled = false;
  pedHeadInst.frustumCulled = false;

  const shirtPalette = [
    0xf43f5e, 0x38bdf8, 0xfacc15, 0x34d399, 0xf97316, 0xa855f7, 0xffffff, 0x0ea5e9, 0xec4899,
    0x22c55e, 0xef4444, 0x6366f1,
  ];
  const pantsPalette = [0x1e293b, 0x334155, 0x1d4ed8, 0x78716c, 0x0f172a, 0xd6d3d1];
  const skinPalette = [0xf5cba7, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0xb6865c];

  for (let i = 0; i < pedCount; i++) {
    colorTmp.setHex(pantsPalette[i % pantsPalette.length]);
    pedLegsInst.setColorAt(i, colorTmp);
    colorTmp.setHex(shirtPalette[(i * 5) % shirtPalette.length]);
    pedTorsoInst.setColorAt(i, colorTmp);
    colorTmp.setHex(skinPalette[(i * 3) % skinPalette.length]);
    pedHeadInst.setColorAt(i, colorTmp);
  }
  if (pedLegsInst.instanceColor) pedLegsInst.instanceColor.needsUpdate = true;
  if (pedTorsoInst.instanceColor) pedTorsoInst.instanceColor.needsUpdate = true;
  if (pedHeadInst.instanceColor) pedHeadInst.instanceColor.needsUpdate = true;
  group.add(pedLegsInst, pedTorsoInst, pedHeadInst);

  // ============================================================================
  // 2. SUNNY BEACH LIFE: UMBRELLAS, TOWELS, LIFEGUARD TOWERS & PARK FOUNTAINS
  // ============================================================================
  const umbrellaCount = 48;
  const umbCanopyGeo = trackGeo(new THREE.ConeGeometry(2.15, 0.88, 8));
  umbCanopyGeo.translate(0, 2.55, 0);
  const umbPoleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6));
  umbPoleGeo.translate(0, 1.3, 0);
  const towelGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.08, 2.4));
  towelGeo.translate(0, 0.06, 0);

  const umbCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide}),
  );
  const umbPoleMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.45, metalness: 0.3}),
  );
  const towelMat = trackMat(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.9}));

  const umbCanopyInst = new THREE.InstancedMesh(umbCanopyGeo, umbCanopyMat, umbrellaCount);
  const umbPoleInst = new THREE.InstancedMesh(umbPoleGeo, umbPoleMat, umbrellaCount);
  const towelInst = new THREE.InstancedMesh(towelGeo, towelMat, umbrellaCount);
  const beachColors = [0xff4d6d, 0x06b6d4, 0xfbbf24, 0x10b981, 0xf97316, 0x8b5cf6, 0x3b82f6];

  for (let i = 0; i < umbrellaCount; i++) {
    const ux = 168 + rng() * 19;
    const uz = -520 + (i / umbrellaCount) * 720 + (rng() - 0.5) * 14;
    const uy = 1.6 + Math.max(0, (192 - ux) * 0.04);
    const tiltX = (rng() - 0.5) * 0.2;
    const tiltZ = (rng() - 0.5) * 0.2;
    const rotY = rng() * Math.PI * 2;
    const sc = 0.85 + rng() * 0.3;

    dummy.position.set(ux, uy, uz);
    dummy.rotation.set(tiltX, rotY, tiltZ);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    umbCanopyInst.setMatrixAt(i, dummy.matrix);
    umbPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(ux + 1.4, uy, uz + 0.6);
    dummy.rotation.set(0, rotY + 0.4, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    towelInst.setMatrixAt(i, dummy.matrix);

    colorTmp.setHex(beachColors[i % beachColors.length]);
    umbCanopyInst.setColorAt(i, colorTmp);
    colorTmp.setHex(beachColors[(i + 3) % beachColors.length]);
    towelInst.setColorAt(i, colorTmp);
  }
  umbCanopyInst.instanceMatrix.needsUpdate = true;
  umbPoleInst.instanceMatrix.needsUpdate = true;
  towelInst.instanceMatrix.needsUpdate = true;
  if (umbCanopyInst.instanceColor) umbCanopyInst.instanceColor.needsUpdate = true;
  if (towelInst.instanceColor) towelInst.instanceColor.needsUpdate = true;
  umbCanopyInst.computeBoundingSphere();
  umbPoleInst.computeBoundingSphere();
  towelInst.computeBoundingSphere();
  group.add(umbCanopyInst, umbPoleInst, towelInst);

  // 4 Iconic Baywatch-Style Coastal Lifeguard Towers along the beach
  const lgWoodMat = trackMat(new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.72}));
  const lgRoofMat = trackMat(new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.5}));
  const lgRedMat = trackMat(new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.45}));
  const lgPositions: [number, number][] = [
    [176, -420],
    [178, -210],
    [177, -15],
    [179, 155],
  ];
  lgPositions.forEach(([lx, lz]) => {
    const tower = new THREE.Group();
    tower.position.set(lx, 1.8, lz);
    const legs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 3.6, 3.2)), lgWoodMat);
    legs.position.y = 1.8;
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.35, 4.4)), lgWoodMat);
    deck.position.y = 3.6;
    const booth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.5, 3.2)), lgWoodMat);
    booth.position.y = 4.95;
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.1, 1.4, 4)), lgRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.9;
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.4, 0.65)), lgRedMat);
    board.position.set(1.75, 4.7, 0);
    tower.add(legs, deck, booth, roof, board);
    group.add(tower);
  });

  // Animated Waterfront Park Fountains (3 sparkling tiered plaza fountains)
  const fountainBasinMat = trackMat(new THREE.MeshStandardMaterial({color: 0xdbeafe, roughness: 0.4}));
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const fountainPlumes: THREE.Mesh[] = [];
  const fountainCoords: [number, number][] = [
    [118, -295],
    [118, -110],
    [118, 65],
  ];
  fountainCoords.forEach(([fx, fz]) => {
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.2, 0.45, 8, 20)), fountainBasinMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(fx, 4.55, fz);
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 0.3, 18)), fountainWaterMat);
    pool.position.set(fx, 4.4, fz);
    const plume = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.5, 6.4, 12)), fountainWaterMat);
    plume.rotation.x = Math.PI;
    plume.position.set(fx, 7.6, fz);
    fountainPlumes.push(plume);
    group.add(rim, pool, plume);
  });

  // ============================================================================
  // 3. 22 SOARING COLORFUL STUNT KITES OVER THE BEACH & WATERFRONT PARK
  // ============================================================================
  const kiteAgents: KiteAgent[] = [];
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 2.4);
  kiteShape.lineTo(1.75, 0.35);
  kiteShape.lineTo(0, -2.1);
  kiteShape.lineTo(-1.75, 0.35);
  kiteShape.closePath();
  const kiteGeo = trackGeo(new THREE.ShapeGeometry(kiteShape));
  const kiteTailGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.08));
  const kiteStringMat = trackMat(
    new THREE.LineBasicMaterial({color: 0xe2e8f0, transparent: true, opacity: 0.48}),
  );
  const kitePalette = [
    0xff3366, 0x06b6d4, 0xfacc15, 0x22c55e, 0xf97316, 0xa855f7, 0xec4899, 0x3b82f6,
  ];

  for (let i = 0; i < 22; i++) {
    const onPark = i >= 16;
    const ax = onPark ? 114 + rng() * 14 : 170 + rng() * 19;
    const az = onPark ? -340 + (i - 16) * 95 : -490 + i * 44 + (rng() - 0.5) * 14;
    const ay = onPark ? 5.6 : 3.2;
    const baseAlt = 22 + rng() * 44;

    const kiteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: kitePalette[i % kitePalette.length],
        emissive: kitePalette[i % kitePalette.length],
        emissiveIntensity: 0.22,
        roughness: 0.45,
        side: THREE.DoubleSide,
      }),
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: kitePalette[(i + 3) % kitePalette.length],
        roughness: 0.45,
        side: THREE.DoubleSide,
      }),
    );

    const kGroup = new THREE.Group();
    const sail = new THREE.Mesh(kiteGeo, kiteMat);
    const sc = 0.85 + rng() * 0.65;
    sail.scale.setScalar(sc);
    kGroup.add(sail);

    // Cross spar & fluttering streamer ribbon tail (5 segments)
    const tailSegments: THREE.Mesh[] = [];
    for (let t = 0; t < 5; t++) {
      const bow = new THREE.Mesh(kiteTailGeo, t % 2 === 0 ? accentMat : kiteMat);
      bow.position.set(0, -2.3 * sc - t * 1.15, -0.15 * t);
      bow.rotation.z = Math.PI / 4;
      kGroup.add(bow);
      tailSegments.push(bow);
    }

    const lineGeo = trackGeo(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const stringLine = new THREE.Line(lineGeo, kiteStringMat);
    stringLine.frustumCulled = false;

    group.add(kGroup, stringLine);
    kiteAgents.push({
      anchorX: ax,
      anchorY: ay,
      anchorZ: az,
      baseAlt,
      stringLen: baseAlt,
      phase: rng() * Math.PI * 2,
      speed: 0.65 + rng() * 0.55,
      group: kGroup,
      stringLine,
      tailSegments,
    });
  }

  // ============================================================================
  // 4. ICONIC BOARDWALK PIER FERRIS WHEEL ("AURELIA SKY WHEEL") at (216, 0, -280)
  // ============================================================================
  const pierGroup = new THREE.Group();
  pierGroup.position.set(208, 0, -280);
  const pierWoodMat = trackMat(new THREE.MeshStandardMaterial({color: 0x9a7b5c, roughness: 0.84}));
  const pierSteelMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.26, metalness: 0.68}),
  );
  const pierRimGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  const pierDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(66, 2.2, 26)), pierWoodMat);
  pierDeck.position.set(0, 4.4, 0);
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);
  for (let px = -26; px <= 26; px += 13) {
    for (const pz of [-10, 10]) {
      const piling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 0.9, 9, 8)), pierWoodMat);
      piling.position.set(px, 0.5, pz);
      pierGroup.add(piling);
    }
  }

  // A-frame support legs for the 58m tall coastal Ferris wheel
  const wheelHubY = 39;
  const wheelRadius = 29;
  for (const side of [-1, 1]) {
    for (const zOff of [-5.2, 5.2]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 1.0, 38, 8)), pierSteelMat);
      leg.position.set(10 + side * 7.5, 22, zOff);
      leg.rotation.z = side * 0.36;
      pierGroup.add(leg);
    }
  }
  const hubAxle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 12.5, 16)), pierSteelMat);
  hubAxle.rotation.x = Math.PI / 2;
  hubAxle.position.set(10, wheelHubY, 0);
  pierGroup.add(hubAxle);

  const ferrisWheelRot = new THREE.Group();
  ferrisWheelRot.position.set(10, wheelHubY, 0);
  for (const zOff of [-3.4, 3.4]) {
    const outerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelRadius, 0.55, 8, 36)), pierRimGlowMat);
    outerRim.position.z = zOff;
    const innerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelRadius * 0.62, 0.35, 8, 28)), pierSteelMat);
    innerRim.position.z = zOff;
    ferrisWheelRot.add(outerRim, innerRim);
  }
  // 16 Radial spokes + 16 self-leveling colorful passenger gondolas
  const ferrisGondolas: THREE.Group[] = [];
  const gondolaGeo = trackGeo(new THREE.BoxGeometry(3.4, 3.8, 4.4));
  const gondolaColors = [0xf43f5e, 0x0ea5e9, 0xfacc15, 0x10b981, 0xf97316, 0x8b5cf6];
  const gondolaMats = gondolaColors.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({color: hex, roughness: 0.32, metalness: 0.25})),
  );
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, wheelRadius * 2, 6));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    for (const zOff of [-3.4, 3.4]) {
      const sp = new THREE.Mesh(spokeGeo, pierSteelMat);
      sp.position.z = zOff;
      sp.rotation.z = a;
      ferrisWheelRot.add(sp);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const gHolder = new THREE.Group();
    gHolder.position.set(Math.cos(a) * wheelRadius, Math.sin(a) * wheelRadius, 0);
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 7.2, 6)), pierSteelMat);
    bar.rotation.x = Math.PI / 2;
    const cabin = new THREE.Mesh(gondolaGeo, gondolaMats[i % gondolaMats.length]);
    cabin.position.y = -2.3;
    gHolder.add(bar, cabin);
    ferrisWheelRot.add(gHolder);
    ferrisGondolas.push(gHolder);
  }
  pierGroup.add(ferrisWheelRot);
  group.add(pierGroup);
  colliders.push({cx: 218, cy: 36, cz: -280, hx: 32, hy: 36, hz: 14});

  // ============================================================================
  // 5. LIVE AURELIA BAY JETSKI RACE WITH MARKED LAPS (Offshore x=265..520, z=-220..190)
  // ============================================================================
  const racePoints = [
    new THREE.Vector3(315, 0.4, -145), // Start / Finish straight (heading south-east)
    new THREE.Vector3(445, 0.4, -190), // Turn 1 sweeping apex
    new THREE.Vector3(520, 0.4, -70), // Fast outer straight
    new THREE.Vector3(485, 0.4, 95), // Turn 2 hairpin entry
    new THREE.Vector3(375, 0.4, 175), // South turn apex
    new THREE.Vector3(285, 0.4, 90), // Chicane left
    new THREE.Vector3(345, 0.4, -15), // Inner S-bend chicane right
    new THREE.Vector3(275, 0.4, -95), // Final turn onto Start/Finish straight
  ];
  const raceCurve = new THREE.CatmullRomCurve3(racePoints, true, 'catmullrom', 0.45);

  // Floating Start/Finish Arch Gantry at t = 0
  const startPos = raceCurve.getPointAt(0);
  const startTan = raceCurve.getTangentAt(0).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);

  const archGroup = new THREE.Group();
  archGroup.position.set(startPos.x, 0.4, startPos.z);
  archGroup.rotation.y = startYaw;

  const archOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.4, metalness: 0.1}),
  );
  const archCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );
  const archBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.jetskiBannerMap,
      roughness: 0.35,
      emissive: 0x1e293b,
      emissiveIntensity: 0.25,
    }),
  );
  const archSpan = 34;
  for (const side of [-1, 1]) {
    const pontoon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 1.4, 11.5)), archCyanMat);
    pontoon.position.set(side * (archSpan * 0.5), 0.7, 0);
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.9, 13.5, 12)), archOrangeMat);
    tower.position.set(side * (archSpan * 0.5), 7.4, 0);
    const beacon = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.1, 10, 8)),
      trackMat(new THREE.MeshBasicMaterial({color: 0xfacc15})),
    );
    beacon.position.set(side * (archSpan * 0.5), 14.8, 0);
    archGroup.add(pontoon, tower, beacon);
  }
  const bannerBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(archSpan + 2, 4.4, 1.2)), archBannerMat);
  bannerBox.position.set(0, 12.6, 0);
  // Floating checkered start-line buoys across the water
  for (let b = -3; b <= 3; b++) {
    const lineBuoy = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.65, 8, 6)),
      b % 2 === 0 ? lgWoodMat : archOrangeMat,
    );
    lineBuoy.position.set(b * 4.2, 0.35, 0);
    archGroup.add(lineBuoy);
  }
  archGroup.add(bannerBox);
  group.add(archGroup);

  // 14 Bright Marked Lap / Turn Buoys outlining inner & outer corners of the course
  const buoyOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5722,
      emissive: 0xea580c,
      emissiveIntensity: 0.32,
      roughness: 0.36,
    }),
  );
  const buoyYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      roughness: 0.36,
    }),
  );
  const buoyGeo = trackGeo(new THREE.ConeGeometry(2.1, 4.6, 4));
  const buoyBaseGeo = trackGeo(new THREE.CylinderGeometry(2.3, 2.5, 0.7, 10));
  const raceBuoys: {mesh: THREE.Group; phase: number}[] = [];

  for (let i = 1; i <= 14; i++) {
    const u = i / 15;
    const p = raceCurve.getPointAt(u);
    const t = raceCurve.getTangentAt(u).normalize();
    const sideVec = new THREE.Vector3().crossVectors(vUp, t).normalize();
    const isOuter = i % 2 === 0;
    const offset = (isOuter ? 1 : -1) * 16.5;

    const bGroup = new THREE.Group();
    bGroup.position.set(p.x + sideVec.x * offset, 0.35, p.z + sideVec.z * offset);
    const base = new THREE.Mesh(buoyBaseGeo, isOuter ? buoyYellowMat : buoyOrangeMat);
    const cone = new THREE.Mesh(buoyGeo, isOuter ? buoyYellowMat : buoyOrangeMat);
    cone.position.y = 2.4;
    bGroup.add(base, cone);
    group.add(bGroup);
    raceBuoys.push({mesh: bGroup, phase: i * 0.7});
  }

  // 8 Sculpted Multi-Part Racing Jetskis + Leaning Riders + Foaming Roostertails!
  const jetskiColors = [
    0xef4444, 0x06b6d4, 0x84cc16, 0xfacc15, 0xf97316, 0xa855f7, 0xec4899, 0x3b82f6,
  ];
  const jetskiHullGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.72, 3.85));
  const jetskiNoseGeo = trackGeo(new THREE.ConeGeometry(0.78, 1.35, 4));
  jetskiNoseGeo.rotateX(Math.PI / 2);
  jetskiNoseGeo.rotateZ(Math.PI / 4);
  const jetskiSeatGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.45, 1.7));
  const jetskiCowlGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.95));
  const riderTorsoGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.82, 0.42));
  const riderHelmetGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const roosterGeo = trackGeo(new THREE.ConeGeometry(0.95, 5.2, 8));
  roosterGeo.rotateX(-Math.PI * 0.38);
  const jetWakeGeo = trackGeo(new THREE.PlaneGeometry(5.6, 17));
  jetWakeGeo.rotateX(-Math.PI / 2);

  const jetDarkMat = trackMat(new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.45}));
  const jetFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fdfa,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  const jetWakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.boatWakeMap,
      color: 0xffffff,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    }),
  );

  const jetskiRacers: JetskiRacer[] = [];
  for (let i = 0; i < 8; i++) {
    const liveryHex = jetskiColors[i % jetskiColors.length];
    const hullMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: liveryHex,
        roughness: 0.22,
        metalness: 0.3,
        envMapIntensity: 1.35,
      }),
    );
    const vestMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: jetskiColors[(i + 3) % jetskiColors.length],
        roughness: 0.65,
      }),
    );

    const root = new THREE.Group();
    const hull = new THREE.Mesh(jetskiHullGeo, hullMat);
    hull.position.set(0, 0.4, 0);
    const nose = new THREE.Mesh(jetskiNoseGeo, hullMat);
    nose.position.set(0, 0.4, 2.55);
    const seat = new THREE.Mesh(jetskiSeatGeo, jetDarkMat);
    seat.position.set(0, 0.9, -0.35);
    const cowl = new THREE.Mesh(jetskiCowlGeo, hullMat);
    cowl.position.set(0, 1.02, 0.92);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.1, 0.12)), jetDarkMat);
    bar.position.set(0, 1.32, 0.72);
    root.add(hull, nose, seat, cowl, bar);

    const riderGroup = new THREE.Group();
    riderGroup.position.set(0, 1.05, -0.15);
    const torso = new THREE.Mesh(riderTorsoGeo, vestMat);
    torso.position.set(0, 0.45, 0.08);
    torso.rotation.x = 0.24;
    const helmet = new THREE.Mesh(riderHelmetGeo, hullMat);
    helmet.position.set(0, 1.06, 0.2);
    riderGroup.add(torso, helmet);
    root.add(riderGroup);

    const roosterTail = new THREE.Mesh(roosterGeo, jetFoamMat);
    roosterTail.position.set(0, 1.35, -3.5);
    root.add(roosterTail);

    const wakePlane = new THREE.Mesh(jetWakeGeo, jetWakeMat);
    wakePlane.position.set(0, 0.22, -9.8);
    root.add(wakePlane);

    group.add(root);
    jetskiRacers.push({
      root,
      riderGroup,
      roosterTail,
      wakePlane,
      progress: (i * 0.115 + 0.03) % 1,
      baseSpeed: 0.033 + (i % 4) * 0.0022,
      laneOffset: (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 3) * 3.1),
      surgePhase: i * 1.45,
      hopPhase: i * 2.1,
      prevYaw: 0,
      currentBank: 0,
    });
  }

  // ============================================================================
  // 6. 28 FLAPPING COASTAL SEAGULLS WHEELING OVER THE BEACH & JETSKI RACE
  // ============================================================================
  const gullMat = trackMat(new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.7}));
  const gullBodyGeo = trackGeo(new THREE.ConeGeometry(0.18, 1.15, 6));
  gullBodyGeo.rotateX(Math.PI / 2);
  const gullWingGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.06, 0.38));
  gullWingGeo.translate(0.72, 0, 0);

  const seagulls: SeagullAgent[] = [];
  for (let i = 0; i < 28; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(gullBodyGeo, gullMat);
    const lWing = new THREE.Mesh(gullWingGeo, gullMat);
    const rWing = new THREE.Mesh(gullWingGeo, gullMat);
    rWing.scale.x = -1;
    g.add(body, lWing, rWing);
    g.scale.setScalar(0.85 + rng() * 0.4);
    group.add(g);

    const overRace = i < 14;
    seagulls.push({
      group: g,
      leftWing: lWing,
      rightWing: rWing,
      cx: overRace ? 360 + (rng() - 0.5) * 210 : 175 + (rng() - 0.5) * 90,
      cz: overRace ? -20 + (rng() - 0.5) * 280 : -240 + (rng() - 0.5) * 440,
      rx: 28 + rng() * 55,
      rz: 34 + rng() * 68,
      alt: 28 + rng() * 56,
      angle: rng() * Math.PI * 2,
      speed: (rng() > 0.5 ? 1 : -1) * (0.28 + rng() * 0.24),
      flapPhase: rng() * Math.PI * 2,
      flapSpeed: 5.5 + rng() * 3.2,
    });
  }

  // ============================================================================
  // 7. 5 VIBRANT STRIPED HOT-AIR BALLOONS DRIFTING ABOVE AURELIA HILLS & HARBOR
  // ============================================================================
  const balloonProfile: THREE.Vector2[] = [
    new THREE.Vector2(1.4, 0),
    new THREE.Vector2(3.6, 4.2),
    new THREE.Vector2(6.8, 9.5),
    new THREE.Vector2(8.6, 14.5),
    new THREE.Vector2(8.1, 18.8),
    new THREE.Vector2(5.2, 22.0),
    new THREE.Vector2(0.0, 23.2),
  ];
  const balloonEnvGeo = trackGeo(new THREE.LatheGeometry(balloonProfile, 16));
  const balloonBasketGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.2, 2.6));
  const balloonBasketMat = trackMat(new THREE.MeshStandardMaterial({color: 0x92400e, roughness: 0.88}));
  const burnerMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xfde047, transparent: true, opacity: 0.85}),
  );

  const balloonSpecs: [number, number, number, number][] = [
    [-310, 142, -340, 0xf43f5e],
    [460, 128, -460, 0x0ea5e9],
    [-490, 158, 195, 0xf59e0b],
    [125, 165, 385, 0x8b5cf6],
    [740, 136, -65, 0x10b981],
  ];
  const balloons: BalloonAgent[] = [];
  balloonSpecs.forEach(([bx, by, bz, colHex], idx) => {
    const bGroup = new THREE.Group();
    const envMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colHex,
        roughness: 0.6,
        metalness: 0.05,
      }),
    );
    const env = new THREE.Mesh(balloonEnvGeo, envMat);
    // Decorative equator stripe ring
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(8.55, 0.72, 8, 20)),
      trackMat(new THREE.MeshStandardMaterial({color: 0xfef08a, roughness: 0.5})),
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 14.4;
    const basket = new THREE.Mesh(balloonBasketGeo, balloonBasketMat);
    basket.position.y = -4.2;
    const burnerGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 8, 6)), burnerMat);
    burnerGlow.position.y = -0.35;
    bGroup.add(env, stripe, basket, burnerGlow);
    bGroup.position.set(bx, by, bz);
    group.add(bGroup);
    balloons.push({
      group: bGroup,
      burnerGlow,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      driftR: 28 + idx * 9,
      phase: idx * 1.35,
      speed: 0.055 + idx * 0.008,
    });
  });

  // ============================================================================
  // QUALITY SCALING & ZERO-GC PER-FRAME ANIMATION LOOP
  // ============================================================================
  const setQuality = (q: GraphicsQuality) => {
    if (q === 'low') {
      pedLegsInst.count = 85;
      pedTorsoInst.count = 85;
      pedHeadInst.count = 85;
      seagulls.forEach((g, i) => {
        g.group.visible = i < 10;
      });
    } else if (q === 'medium') {
      pedLegsInst.count = 165;
      pedTorsoInst.count = 165;
      pedHeadInst.count = 165;
      seagulls.forEach((g, i) => {
        g.group.visible = i < 20;
      });
    } else {
      pedLegsInst.count = pedCount;
      pedTorsoInst.count = pedCount;
      pedHeadInst.count = pedCount;
      seagulls.forEach((g) => {
        g.group.visible = true;
      });
    }
  };

  const update = (dt: number, elapsed: number) => {
    // 1. Animate strolling & jogging pedestrians
    const activePeds = pedLegsInst.count;
    for (let i = 0; i < activePeds; i++) {
      const p = pedAgents[i];
      const dx = p.x1 - p.x0;
      const dz = p.z1 - p.z0;
      const len = Math.max(1, Math.hypot(dx, dz));
      p.t += (p.dir * p.speed * dt) / len;
      if (p.t >= 1) {
        p.t = 1;
        p.dir = -1;
      } else if (p.t <= 0) {
        p.t = 0;
        p.dir = 1;
      }
      const px = p.x0 + dx * p.t;
      const pz = p.z0 + dz * p.t;
      const yaw = Math.atan2(dx * p.dir, dz * p.dir);
      const strideBob = Math.abs(Math.sin(elapsed * p.speed * 3.4 + p.phase)) * 0.11;

      dummy.position.set(px, p.y + strideBob, pz);
      dummy.rotation.set(0, yaw, Math.sin(elapsed * p.speed * 3.4 + p.phase) * 0.045);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pedLegsInst.setMatrixAt(i, dummy.matrix);
      pedTorsoInst.setMatrixAt(i, dummy.matrix);
      pedHeadInst.setMatrixAt(i, dummy.matrix);
    }
    pedLegsInst.instanceMatrix.needsUpdate = true;
    pedTorsoInst.instanceMatrix.needsUpdate = true;
    pedHeadInst.instanceMatrix.needsUpdate = true;

    // 2. Animate soaring beachfront & park stunt kites + taut strings + tail wave
    for (let i = 0; i < kiteAgents.length; i++) {
      const k = kiteAgents[i];
      const w = elapsed * k.speed + k.phase;
      const swayX = Math.sin(w) * 7.5 + Math.cos(w * 0.6) * 3.2;
      const swayZ = Math.sin(w * 2.0) * 5.2;
      const swayY = Math.cos(w * 1.3) * 3.4;
      const kx = k.anchorX + 12 + swayX;
      const ky = k.anchorY + k.baseAlt + swayY;
      const kz = k.anchorZ + swayZ;

      k.group.position.set(kx, ky, kz);
      k.group.rotation.set(
        -0.48 + Math.sin(w * 1.4) * 0.14,
        -Math.PI * 0.5 + Math.cos(w) * 0.22,
        Math.sin(w * 1.8) * 0.32,
      );

      for (let t = 0; t < k.tailSegments.length; t++) {
        k.tailSegments[t].position.x = Math.sin(elapsed * 7.5 + k.phase - t * 0.75) * (0.28 + t * 0.12);
      }

      const posAttr = k.stringLine.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      arr[0] = k.anchorX;
      arr[1] = k.anchorY;
      arr[2] = k.anchorZ;
      arr[3] = kx;
      arr[4] = ky;
      arr[5] = kz;
      posAttr.needsUpdate = true;
    }

    // 3. Revolve Aurelia Sky Wheel & counter-rotate gondolas so passengers stay level
    ferrisWheelRot.rotation.z += dt * 0.16;
    const wheelAngle = ferrisWheelRot.rotation.z;
    for (let i = 0; i < ferrisGondolas.length; i++) {
      ferrisGondolas[i].rotation.z = -wheelAngle;
    }

    // 4. Shimmer park fountain plumes
    for (let i = 0; i < fountainPlumes.length; i++) {
      const p = 0.86 + Math.sin(elapsed * 6.5 + i * 2.1) * 0.16;
      fountainPlumes[i].scale.set(0.95 + (1 - p) * 0.2, p, 0.95 + (1 - p) * 0.2);
    }

    // 5. Bob marked jetski race buoys & animate Start/Finish arch
    for (let i = 0; i < raceBuoys.length; i++) {
      const b = raceBuoys[i];
      b.mesh.position.y = 0.35 + Math.sin(elapsed * 2.4 + b.phase) * 0.28;
      b.mesh.rotation.z = Math.sin(elapsed * 1.9 + b.phase) * 0.12;
    }

    // 6. Live 8-Racer Aurelia Bay Jetski GP Lap Racing AI!
    for (let i = 0; i < jetskiRacers.length; i++) {
      const r = jetskiRacers[i];
      // Dynamic race speed variation so racers battle and trade lead positions across laps
      const surge = 1 + Math.sin(elapsed * 0.55 + r.surgePhase) * 0.14;
      r.progress = (r.progress + r.baseSpeed * surge * dt) % 1;

      raceCurve.getPointAt(r.progress, vPos);
      raceCurve.getTangentAt(r.progress, vTan).normalize();
      vSide.crossVectors(vUp, vTan).normalize();

      // Dynamic overtaking weave across the marked lane
      const dynamicLane = r.laneOffset + Math.sin(elapsed * 0.8 + r.surgePhase) * 2.6;
      const rx = vPos.x + vSide.x * dynamicLane;
      const rz = vPos.z + vSide.z * dynamicLane;
      const yaw = Math.atan2(vTan.x, vTan.z);

      // Compute signed angular turn rate for realistic jetski banking into turns!
      let dYaw = yaw - r.prevYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      r.prevYaw = yaw;
      const targetBank = THREE.MathUtils.clamp((dYaw / Math.max(0.008, dt)) * 0.42, -0.58, 0.58);
      r.currentBank = THREE.MathUtils.damp(r.currentBank, targetBank, 6.5, dt);

      const waveHop = Math.max(0, Math.sin(elapsed * 6.8 + r.hopPhase)) * 0.42;
      r.root.position.set(rx, 0.25 + waveHop, rz);
      r.root.rotation.set(-0.08 - waveHop * 0.18, yaw, r.currentBank);
      r.riderGroup.rotation.z = r.currentBank * 0.65;

      const sprayPulse = 0.85 + Math.sin(elapsed * 16 + r.hopPhase) * 0.22;
      r.roosterTail.scale.set(sprayPulse, sprayPulse * (0.9 + surge * 0.25), sprayPulse);
    }

    // 7. Wheel flapping seagulls over the shoreline & race bay
    for (let i = 0; i < seagulls.length; i++) {
      const g = seagulls[i];
      if (!g.group.visible) continue;
      g.angle += g.speed * dt;
      const gx = g.cx + Math.cos(g.angle) * g.rx;
      const gz = g.cz + Math.sin(g.angle) * g.rz;
      const vx = -Math.sin(g.angle) * g.rx * g.speed;
      const vz = Math.cos(g.angle) * g.rz * g.speed;
      const yaw = Math.atan2(vx, vz);
      const flap = Math.sin(elapsed * g.flapSpeed + g.flapPhase) * 0.55;

      g.group.position.set(gx, g.alt + Math.sin(elapsed * 1.4 + g.flapPhase) * 1.6, gz);
      g.group.rotation.set(0, yaw, g.speed > 0 ? -0.22 : 0.22);
      g.leftWing.rotation.z = flap;
      g.rightWing.rotation.z = -flap;
    }

    // 8. Gently drift scenic hot-air balloons + flicker burners
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i];
      const t = elapsed * b.speed + b.phase;
      b.group.position.set(
        b.baseX + Math.cos(t) * b.driftR,
        b.baseY + Math.sin(t * 1.6) * 6.5,
        b.baseZ + Math.sin(t * 0.8) * b.driftR,
      );
      b.group.rotation.y = elapsed * 0.08 + b.phase;
      const flame = 0.72 + Math.max(0, Math.sin(elapsed * 3.1 + b.phase * 2)) * 0.6;
      b.burnerGlow.scale.setScalar(flame);
    }
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {group, setQuality, update, dispose};
}
