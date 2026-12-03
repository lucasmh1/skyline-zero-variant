import * as THREE from 'three';

export type SmokeTrailMode = 'off' | 'cyan' | 'gold' | 'crimson' | 'tricolor';

export const SMOKE_TRAIL_ORDER: SmokeTrailMode[] = ['off', 'cyan', 'gold', 'crimson', 'tricolor'];

export const SMOKE_TRAIL_LABELS: Record<SmokeTrailMode, string> = {
  off: 'OFF',
  cyan: 'CYAN',
  gold: 'GOLD',
  crimson: 'CRIMSON',
  tricolor: 'TRICOLOR',
};

export interface RingBoostHit {
  ringName: string;
  streak: number;
  bonusCredits: number;
}

export interface AirshowSpectacleRig {
  setSmokeMode: (mode: SmokeTrailMode) => void;
  getSmokeMode: () => SmokeTrailMode;
  launchFireworksSalvo: (origin: THREE.Vector3, forwardDir?: THREE.Vector3) => void;
  update: (
    dt: number,
    elapsed: number,
    aircraftPos: THREE.Vector3,
    aircraftQuat: THREE.Quaternion,
    aircraftSpeedMs: number,
    isLanded: boolean,
    onFireworkDetonate?: () => void,
  ) => RingBoostHit | null;
  dispose: () => void;
}

interface SmokePuff {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  baseScale: number;
  color: THREE.Color;
}

interface BoostRingNode {
  name: string;
  pos: THREE.Vector3;
  group: THREE.Group;
  innerRing: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  cooldown: number;
}

interface FireworkSpark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: THREE.Color;
}

interface FireworkShell {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  paletteIndex: number;
}

const SMOKE_POOL_SIZE = 156;
const FIREWORK_SPARK_POOL = 220;
const FIREWORK_SHELL_POOL = 12;

const _dummy = new THREE.Object3D();
const _wingLeft = new THREE.Vector3();
const _wingRight = new THREE.Vector3();
const _aftCenter = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _tmpColor = new THREE.Color();

const RING_LOCATIONS: {name: string; x: number; y: number; z: number; rotY: number}[] = [
  {name: 'Harbor Gate Ring', x: 82, y: 42, z: -135, rotY: 0.25},
  {name: 'Twin Towers Thread', x: -42, y: 88, z: -72, rotY: 0.9},
  {name: 'Lighthouse Thermal Ring', x: 358, y: 66, z: -308, rotY: -0.6},
  {name: 'Bay Bridge Arch Ring', x: -245, y: 54, z: -265, rotY: 0.45},
  {name: 'Downtown Canyon Ring', x: -130, y: 74, z: 112, rotY: 1.35},
  {name: 'Marina Jetstream Ring', x: 255, y: 38, z: 155, rotY: -0.35},
  {name: 'Mountain Saddle Ring', x: -340, y: 122, z: 240, rotY: 0.8},
  {name: 'Skyline Apex Ring', x: 35, y: 126, z: 210, rotY: 0.15},
];

const FIREWORK_PALETTES = [
  [0x38bdf8, 0xe0f2fe, 0x0ea5e9], // Electric sky-cyan
  [0xf59e0b, 0xfef3c7, 0xf97316], // Solar gold
  [0xf43f5e, 0xfda4af, 0xfb7185], // Crimson rose
  [0x34d399, 0xa7f3d0, 0x22d3ee], // Emerald mint
  [0xa78bfa, 0xf5d0fe, 0x38bdf8], // Aurora violet
];

const SMOKE_COLOR_CYAN = new THREE.Color('#38BDF8');
const SMOKE_COLOR_GOLD = new THREE.Color('#F59E0B');
const SMOKE_COLOR_CRIMSON = new THREE.Color('#F43F5E');
const SMOKE_COLOR_WHITE = new THREE.Color('#F8FAFC');
const SMOKE_COLOR_BLUE = new THREE.Color('#2563EB');

const RING_READY_COLOR = new THREE.Color('#38BDF8');
const RING_INNER_READY = new THREE.Color('#F59E0B');
const RING_COOLDOWN_COLOR = new THREE.Color('#34D399');

/**
 * Interactive 3D Airshow & Flight Playground system:
 * 1. Wingtip Colored Airshow Smoke Trails (156-puff zero-GC InstancedMesh pool)
 * 2. 8 Holographic Mid-Air Aero-Boost Slipstream Rings (refill boost + surge + credits + streak)
 * 3. On-Demand & Celebration Multi-Shell Aerial Fireworks Salvos
 */
export function createAirshowSpectacle(parentGroup: THREE.Group): AirshowSpectacleRig {
  const group = new THREE.Group();
  group.name = 'airshow_spectacle';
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

  // -------------------------------------------------------------------------
  // 1. AIRSHOW WINGTIP SMOKE TRAIL POOL (Zero-GC InstancedMesh)
  // -------------------------------------------------------------------------
  const smokeGeo = trackGeo(new THREE.IcosahedronGeometry(1.0, 1));
  const smokeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_POOL_SIZE);
  smokeMesh.frustumCulled = false;
  smokeMesh.renderOrder = 2;

  const smokePool: SmokePuff[] = [];
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
    smokeMesh.setMatrixAt(i, _dummy.matrix);
    smokeMesh.setColorAt(i, SMOKE_COLOR_WHITE);
    smokePool.push({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 2.2,
      baseScale: 0.85,
      color: new THREE.Color('#38BDF8'),
    });
  }
  smokeMesh.instanceMatrix.needsUpdate = true;
  if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
  group.add(smokeMesh);

  let smokeMode: SmokeTrailMode = 'off';
  let smokeEmitTimer = 0;
  let smokeCursor = 0;

  const spawnSmokePuff = (x: number, y: number, z: number, color: THREE.Color, scale = 0.9) => {
    const p = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % SMOKE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = (Math.random() - 0.5) * 1.4;
    p.vy = 0.65 + Math.random() * 0.9;
    p.vz = (Math.random() - 0.5) * 1.4;
    p.age = 0;
    p.maxAge = 2.4 + Math.random() * 0.7;
    p.baseScale = scale;
    p.color.copy(color);
  };

  // -------------------------------------------------------------------------
  // 2. 8 HOLOGRAPHIC MID-AIR AERO-BOOST SLIPSTREAM RINGS
  // -------------------------------------------------------------------------
  const outerRingGeo = trackGeo(new THREE.TorusGeometry(10.5, 0.42, 12, 36));
  const innerRingGeo = trackGeo(new THREE.TorusGeometry(8.9, 0.2, 8, 32));
  const pylonGeo = trackGeo(new THREE.BoxGeometry(0.65, 2.2, 0.65));
  const pylonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1E293B'),
      metalness: 0.85,
      roughness: 0.28,
    }),
  );

  const boostRings: BoostRingNode[] = [];
  for (const cfg of RING_LOCATIONS) {
    const rGroup = new THREE.Group();
    rGroup.position.set(cfg.x, cfg.y, cfg.z);
    rGroup.rotation.y = cfg.rotY;

    const outerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: RING_READY_COLOR.clone(),
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const outerMesh = new THREE.Mesh(outerRingGeo, outerMat);
    rGroup.add(outerMesh);

    const innerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: RING_INNER_READY.clone(),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const innerMesh = new THREE.Mesh(innerRingGeo, innerMat);
    rGroup.add(innerMesh);

    // 4 sleek metallic stabilizing pods around the ring circumference
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const pod = new THREE.Mesh(pylonGeo, pylonMat);
      pod.position.set(Math.cos(a) * 10.6, Math.sin(a) * 10.6, 0);
      pod.rotation.z = a;
      rGroup.add(pod);
    }

    group.add(rGroup);
    boostRings.push({
      name: cfg.name,
      pos: new THREE.Vector3(cfg.x, cfg.y, cfg.z),
      group: rGroup,
      innerRing: innerMesh,
      outerMat,
      innerMat,
      cooldown: 0,
    });
  }

  let ringStreak = 0;
  let streakTimer = 0;

  // -------------------------------------------------------------------------
  // 3. ON-DEMAND & CELEBRATION AERIAL FIREWORKS SALVO SYSTEM
  // -------------------------------------------------------------------------
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.75, 0));
  const sparkMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, FIREWORK_SPARK_POOL);
  sparkMesh.frustumCulled = false;
  sparkMesh.renderOrder = 3;

  const sparks: FireworkSpark[] = [];
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < FIREWORK_SPARK_POOL; i++) {
    sparkMesh.setMatrixAt(i, _dummy.matrix);
    sparkMesh.setColorAt(i, SMOKE_COLOR_GOLD);
    sparks.push({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 1.5,
      size: 1,
      color: new THREE.Color('#F59E0B'),
    });
  }
  sparkMesh.instanceMatrix.needsUpdate = true;
  if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  group.add(sparkMesh);

  const shells: FireworkShell[] = [];
  for (let i = 0; i < FIREWORK_SHELL_POOL; i++) {
    shells.push({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      fuse: 0,
      paletteIndex: 0,
    });
  }

  let sparkCursor = 0;
  let shellCursor = 0;

  const spawnSpark = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    hex: number,
    maxAge: number,
    size: number,
  ) => {
    const s = sparks[sparkCursor];
    sparkCursor = (sparkCursor + 1) % FIREWORK_SPARK_POOL;
    s.active = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.vx = vx;
    s.vy = vy;
    s.vz = vz;
    s.age = 0;
    s.maxAge = maxAge;
    s.size = size;
    s.color.setHex(hex);
  };

  const launchFireworksSalvo = (origin: THREE.Vector3, forwardDir?: THREE.Vector3) => {
    const fx = forwardDir ? forwardDir.x : 0;
    const fz = forwardDir ? forwardDir.z : -1;
    const fLen = Math.hypot(fx, fz) || 1;
    const nx = fx / fLen;
    const nz = fz / fLen;
    const rx = -nz;
    const rz = nx;

    for (let i = 0; i < 5; i++) {
      const sh = shells[shellCursor];
      shellCursor = (shellCursor + 1) % FIREWORK_SHELL_POOL;
      const spread = (i - 2) * 24;
      const ahead = 88 + (i % 2) * 26;
      sh.active = true;
      sh.x = origin.x + nx * ahead + rx * spread;
      sh.y = Math.max(12, origin.y - 12);
      sh.z = origin.z + nz * ahead + rz * spread;
      sh.vx = (Math.random() - 0.5) * 6;
      sh.vy = 42 + Math.random() * 16;
      sh.vz = (Math.random() - 0.5) * 6;
      sh.fuse = 0.55 + i * 0.19 + Math.random() * 0.12;
      sh.paletteIndex = (i + Math.floor(Math.random() * FIREWORK_PALETTES.length)) % FIREWORK_PALETTES.length;
    }
  };

  const update: AirshowSpectacleRig['update'] = (
    dt,
    elapsed,
    aircraftPos,
    aircraftQuat,
    aircraftSpeedMs,
    isLanded,
    onFireworkDetonate,
  ) => {
    // 1. Emit & animate airshow wingtip smoke trails
    if (smokeMode !== 'off' && !isLanded && aircraftSpeedMs > 6) {
      smokeEmitTimer += dt;
      const emitInterval = smokeMode === 'tricolor' ? 0.048 : 0.036;
      if (smokeEmitTimer >= emitInterval) {
        smokeEmitTimer = 0;
        _wingLeft.set(-4.6, 0.25, 1.4).applyQuaternion(aircraftQuat).add(aircraftPos);
        _wingRight.set(4.6, 0.25, 1.4).applyQuaternion(aircraftQuat).add(aircraftPos);

        if (smokeMode === 'tricolor') {
          _aftCenter.set(0, 0.2, 2.8).applyQuaternion(aircraftQuat).add(aircraftPos);
          spawnSmokePuff(_wingLeft.x, _wingLeft.y, _wingLeft.z, SMOKE_COLOR_CRIMSON, 0.92);
          spawnSmokePuff(_aftCenter.x, _aftCenter.y, _aftCenter.z, SMOKE_COLOR_WHITE, 1.02);
          spawnSmokePuff(_wingRight.x, _wingRight.y, _wingRight.z, SMOKE_COLOR_BLUE, 0.92);
        } else {
          const col =
            smokeMode === 'gold'
              ? SMOKE_COLOR_GOLD
              : smokeMode === 'crimson'
                ? SMOKE_COLOR_CRIMSON
                : SMOKE_COLOR_CYAN;
          spawnSmokePuff(_wingLeft.x, _wingLeft.y, _wingLeft.z, col, 0.95);
          spawnSmokePuff(_wingRight.x, _wingRight.y, _wingRight.z, col, 0.95);
        }
      }
    }

    let smokeDirty = false;
    for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
      const p = smokePool[i];
      if (!p.active) continue;
      smokeDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        smokeMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const life = p.age / p.maxAge;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      // Billow out smoothly then taper away cleanly
      const scale =
        life < 0.72
          ? p.baseScale * (0.75 + life * 3.1)
          : p.baseScale * (0.75 + 0.72 * 3.1) * Math.max(0, 1 - (life - 0.72) / 0.28);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.age * 0.7, p.age * 0.5, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      smokeMesh.setMatrixAt(i, _dummy.matrix);
      _tmpColor.copy(p.color).lerp(SMOKE_COLOR_WHITE, life * 0.48);
      smokeMesh.setColorAt(i, _tmpColor);
    }
    if (smokeDirty) {
      smokeMesh.instanceMatrix.needsUpdate = true;
      if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
    }

    // 2. Animate & detect Aero-Boost Slipstream Rings
    if (streakTimer > 0) {
      streakTimer = Math.max(0, streakTimer - dt);
      if (streakTimer === 0) ringStreak = 0;
    }

    let ringHit: RingBoostHit | null = null;
    for (let i = 0; i < boostRings.length; i++) {
      const r = boostRings[i];
      r.innerRing.rotation.z = elapsed * (1.2 + i * 0.1);
      r.group.position.y = r.pos.y + Math.sin(elapsed * 1.4 + i) * 1.25;

      if (r.cooldown > 0) {
        r.cooldown = Math.max(0, r.cooldown - dt);
        r.outerMat.color.copy(RING_COOLDOWN_COLOR);
        r.outerMat.opacity = 0.28 + 0.14 * Math.sin(elapsed * 6);
        r.innerMat.opacity = 0.22;
      } else {
        r.outerMat.color.copy(RING_READY_COLOR);
        r.outerMat.opacity = 0.76 + 0.2 * Math.sin(elapsed * 3.2 + i);
        r.innerMat.opacity = 0.65 + 0.2 * Math.cos(elapsed * 4.0 + i);

        if (!isLanded) {
          const dx = aircraftPos.x - r.group.position.x;
          const dy = aircraftPos.y - r.group.position.y;
          const dz = aircraftPos.z - r.group.position.z;
          if (dx * dx + dy * dy + dz * dz < 12.2 * 12.2) {
            r.cooldown = 14.0;
            ringStreak = Math.min(8, ringStreak + 1);
            streakTimer = 22.0;
            ringHit = {
              ringName: r.name,
              streak: ringStreak,
              bonusCredits: 150 * ringStreak,
            };
          }
        }
      }
    }

    // 3. Animate Fireworks Shells & Radial Spark Bursts
    let sparkDirty = false;
    for (let i = 0; i < FIREWORK_SHELL_POOL; i++) {
      const sh = shells[i];
      if (!sh.active) continue;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += sh.vz * dt;
      sh.vy -= 14 * dt;
      sh.fuse -= dt;

      // Rising golden tracer spark
      spawnSpark(sh.x, sh.y, sh.z, 0, -4, 0, 0xfef3c7, 0.28, 0.75);

      if (sh.fuse <= 0) {
        sh.active = false;
        const pal = FIREWORK_PALETTES[sh.paletteIndex];
        const count = 34;
        for (let k = 0; k < count; k++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 22 + Math.random() * 24;
          const vx = Math.sin(phi) * Math.cos(theta) * speed;
          const vy = Math.cos(phi) * speed + 6;
          const vz = Math.sin(phi) * Math.sin(theta) * speed;
          const colHex = pal[k % pal.length];
          spawnSpark(sh.x, sh.y, sh.z, vx, vy, vz, colHex, 1.35 + Math.random() * 0.65, 1.25);
        }
        onFireworkDetonate?.();
      }
    }

    for (let i = 0; i < FIREWORK_SPARK_POOL; i++) {
      const s = sparks[i];
      if (!s.active) continue;
      sparkDirty = true;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const life = s.age / s.maxAge;
      s.vx *= Math.exp(-0.95 * dt);
      s.vz *= Math.exp(-0.95 * dt);
      s.vy -= 13.5 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const flicker = 0.72 + 0.28 * Math.sin(elapsed * 42 + i);
      const scale = s.size * (1 - life) * flicker;
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(elapsed * 4 + i, elapsed * 3, 0);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, _dummy.matrix);
      sparkMesh.setColorAt(i, s.color);
    }

    if (sparkDirty) {
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    }

    // Keep unused _forward reference clean for potential future directional spawns
    _forward.set(0, 0, -1).applyQuaternion(aircraftQuat);

    return ringHit;
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    setSmokeMode: (mode) => {
      smokeMode = mode;
    },
    getSmokeMode: () => smokeMode,
    launchFireworksSalvo,
    update,
    dispose,
  };
}
