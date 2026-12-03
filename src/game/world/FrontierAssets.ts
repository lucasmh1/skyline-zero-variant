import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import type {ActiveWeather, GraphicsQuality, TimeOfDay} from '../types';
import type {StaticBoxCollider} from './CoastalCityWorld';

export interface FrontierAssetsHandle {
  update: (
    dt: number,
    elapsed: number,
    aircraftPos: THREE.Vector3,
    weather: ActiveWeather,
    tod: TimeOfDay,
  ) => void;
  setQuality: (q: GraphicsQuality) => void;
  triggerPostStormRainbow: () => void;
  dispose: () => void;
}

interface WhaleAgent {
  group: THREE.Group;
  splashRing: THREE.Mesh;
  baseX: number;
  baseZ: number;
  heading: number;
  period: number;
  phase: number;
  scale: number;
}

interface DolphinAgent {
  mesh: THREE.Group;
  cx: number;
  cz: number;
  radius: number;
  angle: number;
  speed: number;
  hopPhase: number;
}

interface FireworkShell {
  rocket: THREE.Mesh;
  burstPoints: THREE.Points;
  burstMat: THREE.PointsMaterial;
  burstGeo: THREE.BufferGeometry;
  baseDirs: Float32Array;
  originX: number;
  originZ: number;
  peakY: number;
  timer: number;
  cycleDur: number;
  color: THREE.Color;
}

/**
 * Rich 3D Frontier Landmarks, Maritime Traffic, Wildlife & Atmospheric Effects for SKYLINE ZERO:
 *  - Heavy Container Cargo Freighter Ship + Harbor Tugboat cruising South Port Channel
 *  - Coastal Boardwalk Roller Coaster (Tubular Steel Track + Animated 4-Car Train)
 *  - Breaching Humpback Whales & Leaping Dolphin Pod in Azure Bay
 *  - Red-Rock Hydro Dam Animated Cascading Waterfalls & Mist Plumes
 *  - North Point Lighthouse 360° Rotating Volumetric Searchlight Beam
 *  - Harbor Celebration Fireworks Battery (Bursting 3D Radial Shells at Dusk/Night)
 *  - Illuminated Red/Green Bobbing Harbor Channel Buoys, Beach Cabanas, Mojave Jet Displays & Parked Cars
 *  - Post-Storm Double-Band Shimmering 3D Rainbow Arch + Aircraft Low-Altitude Sea-Spray Downwash Ring
 */
export function createFrontierAssets(
  parentGroup: THREE.Group,
  colliders: StaticBoxCollider[],
): FrontierAssetsHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_frontier_3d_assets';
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

  let seed = 88421;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const vPos = new THREE.Vector3();
  const vTan = new THREE.Vector3();
  const vLook = new THREE.Vector3();

  // =========================================================================
  // 1. HEAVY CONTAINER CARGO FREIGHTER SHIP + HARBOR TUGBOAT (Azure Shipping Lane)
  // =========================================================================
  const freighterGroup = new THREE.Group();
  const hullDarkMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x162436, roughness: 0.56, metalness: 0.42}),
  );
  const hullRedMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x8f2424, roughness: 0.62, metalness: 0.25}),
  );
  const deckSteelMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x3a4a5e, roughness: 0.72, metalness: 0.32}),
  );
  const bridgeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.34, metalness: 0.14}),
  );
  const bridgeGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.86,
    }),
  );
  const funnelOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xea580c, roughness: 0.48, metalness: 0.22}),
  );
  const wakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Lower anti-fouling red waterline hull + upper navy freeboard + flared bow
  const fWaterline = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 4.2, 118)), hullRedMat);
  fWaterline.position.set(0, 1.4, 0);
  const fHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(23, 7.6, 114)), hullDarkMat);
  fHull.position.set(0, 6.8, -1);
  fHull.castShadow = true;
  const fBow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(13.5, 24, 4)), hullDarkMat);
  fBow.rotation.x = -Math.PI / 2;
  fBow.rotation.y = Math.PI / 4;
  fBow.scale.set(0.84, 1.0, 0.52);
  fBow.position.set(0, 6.4, -68);
  const fDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21.6, 0.8, 112)), deckSteelMat);
  fDeck.position.set(0, 10.9, -1);

  // Aft 6-tier white command bridge tower + wings + radar mast + smokestack
  const fBridgeBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19, 16, 15)), bridgeWhiteMat);
  fBridgeBase.position.set(0, 19, 41);
  fBridgeBase.castShadow = true;
  const fBridgeWings = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27, 3.2, 5.2)), bridgeWhiteMat);
  fBridgeWings.position.set(0, 26.5, 38.5);
  const fBridgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 1.6, 5.6)), bridgeGlassMat);
  fBridgeWin.position.set(0, 26.6, 38.3);
  const fFunnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 3.0, 11, 10)), funnelOrangeMat);
  fFunnel.position.set(0, 26.5, 49.5);
  const fFunnelCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.35, 2.35, 2.2, 10)), hullDarkMat);
  fFunnelCap.position.set(0, 32.2, 49.5);
  const fMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.55, 13, 8)), bridgeWhiteMat);
  fMast.position.set(0, 34, 38.5);

  // Stacked multicolored 3D shipping containers along the cargo deck (48 containers via InstancedMesh!)
  const containerGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.5, 8.2));
  const containerMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.62, metalness: 0.34}),
  );
  const containerPalette = [0xdc2626, 0x2563eb, 0x059669, 0xd97706, 0x0284c7, 0x7c3aed, 0x475569, 0xe11d48];
  const containerInst = new THREE.InstancedMesh(containerGeo, containerMat, 96);
  let cIdx = 0;
  for (let bay = 0; bay < 6; bay++) {
    const bz = -44 + bay * 12.6;
    for (let col = 0; col < 5; col++) {
      const bx = -7.6 + col * 3.8;
      const tiers = 2 + Math.floor(rng() * 2.4);
      for (let tier = 0; tier < tiers && cIdx < 96; tier++) {
        dummy.position.set(bx, 12.6 + tier * 2.58, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        containerInst.setMatrixAt(cIdx, dummy.matrix);
        colorTmp.setHex(containerPalette[Math.floor(rng() * containerPalette.length)]);
        containerInst.setColorAt(cIdx, colorTmp);
        cIdx++;
      }
    }
  }
  containerInst.count = cIdx;
  containerInst.instanceMatrix.needsUpdate = true;
  if (containerInst.instanceColor) containerInst.instanceColor.needsUpdate = true;

  // Foaming ocean V-wake trailing behind the freighter
  const fWake = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 92)), wakeMat);
  fWake.rotation.x = -Math.PI / 2;
  fWake.position.set(0, 0.38, 102);

  // Rising freighter funnel smoke puffs
  const smokeMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xcbd5e1, transparent: true, opacity: 0.32, depthWrite: false}),
  );
  const smokeGeo = trackGeo(new THREE.DodecahedronGeometry(2.1, 1));
  const funnelPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(smokeGeo, smokeMat);
    freighterGroup.add(puff);
    funnelPuffs.push(puff);
  }

  freighterGroup.add(
    fWaterline,
    fHull,
    fBow,
    fDeck,
    fBridgeBase,
    fBridgeWings,
    fBridgeWin,
    fFunnel,
    fFunnelCap,
    fMast,
    containerInst,
    fWake,
  );
  group.add(freighterGroup);

  // Escort Harbor Tugboat steaming ahead-port of the freighter
  const tugGroup = new THREE.Group();
  const tugHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 2.8, 16)), hullRedMat);
  tugHull.position.set(0, 1.4, 0);
  const tugBow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.1, 2.8, 8)), hullDarkMat);
  tugBow.position.set(0, 1.4, -8.2);
  const tugCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 3.4, 6.2)), bridgeWhiteMat);
  tugCab.position.set(0, 4.3, -1.2);
  const tugGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 1.35, 5.2)), bridgeGlassMat);
  tugGlass.position.set(0, 4.7, -1.6);
  const tugStack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.8, 2.8, 8)), funnelOrangeMat);
  tugStack.position.set(0, 6.8, 0.8);
  const tugMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 4.2, 6)), bridgeWhiteMat);
  tugMast.position.set(0, 7.6, -2.2);
  const tugWake = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.5, 22)), wakeMat);
  tugWake.rotation.x = -Math.PI / 2;
  tugWake.position.set(0, 0.36, 17);
  tugGroup.add(tugHull, tugBow, tugCab, tugGlass, tugStack, tugMast, tugWake);
  group.add(tugGroup);

  // =========================================================================
  // 2. COASTAL BOARDWALK ROLLER COASTER (Next to Aurelia Sky Wheel, x=198, z=215)
  // =========================================================================
  const coasterGroup = new THREE.Group();
  const coasterOriginX = 202;
  const coasterOriginZ = 212;
  coasterGroup.position.set(coasterOriginX, 0, coasterOriginZ);

  const coasterPts: THREE.Vector3[] = [
    new THREE.Vector3(-12, 8, 42),
    new THREE.Vector3(-12, 18, 18),
    new THREE.Vector3(-12, 34, -12), // Tall oceanfront lift hill peak
    new THREE.Vector3(-4, 15, -34), // Steep banked plunge
    new THREE.Vector3(12, 26, -24), // Second camelback airtime crest
    new THREE.Vector3(14, 12, -2),
    new THREE.Vector3(12, 22, 20), // Turnaround high bank
    new THREE.Vector3(2, 10, 46),
  ];
  const coasterCurve = new THREE.CatmullRomCurve3(coasterPts, true, 'catmullrom', 0.5);
  const trackRailGeo = trackGeo(new THREE.TubeGeometry(coasterCurve, 120, 0.58, 8, true));
  const trackRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x881337,
      emissiveIntensity: 0.25,
      roughness: 0.34,
      metalness: 0.62,
    }),
  );
  const trackMesh = new THREE.Mesh(trackRailGeo, trackRailMat);
  trackMesh.castShadow = true;
  coasterGroup.add(trackMesh);

  // Support trestle columns grounded cleanly on the waterfront boardwalk pier
  const supportMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.45, metalness: 0.55}),
  );
  const pierDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(44, 3.2, 106)),
    trackMat(new THREE.MeshStandardMaterial({color: 0x7c5c3e, roughness: 0.85, metalness: 0.05})),
  );
  pierDeck.position.set(1, 2.2, 5);
  pierDeck.receiveShadow = true;
  coasterGroup.add(pierDeck);

  const colGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 1, 8));
  const colInst = new THREE.InstancedMesh(colGeo, supportMat, 30);
  for (let i = 0; i < 30; i++) {
    coasterCurve.getPointAt(i / 30, vPos);
    const h = Math.max(2, vPos.y - 3.6);
    dummy.position.set(vPos.x, 3.6 + h * 0.5, vPos.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  }
  colInst.instanceMatrix.needsUpdate = true;
  coasterGroup.add(colInst);

  // Animated 4-Car Coaster Train racing smoothly along the closed track
  const carGeo = trackGeo(new THREE.BoxGeometry(2.1, 1.35, 3.2));
  const carGlowGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.32, 3.0));
  const carBodyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.24, metalness: 0.65}),
  );
  const carNeonMat = trackMat(new THREE.MeshBasicMaterial({color: 0xfacc15}));
  const coasterCars: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(carGeo, carBodyMat);
    body.position.y = 0.85;
    const stripe = new THREE.Mesh(carGlowGeo, carNeonMat);
    stripe.position.y = 1.1;
    car.add(body, stripe);
    coasterGroup.add(car);
    coasterCars.push(car);
  }

  group.add(coasterGroup);
  colliders.push({cx: coasterOriginX, cy: 17, cz: coasterOriginZ + 4, hx: 18, hy: 17, hz: 48});

  // =========================================================================
  // 3. BREACHING HUMPBACK WHALES (2) & LEAPING DOLPHIN POD (6)
  // =========================================================================
  const whaleMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e3a5f, roughness: 0.34, metalness: 0.16}),
  );
  const whaleBellyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xcbd5e1, roughness: 0.46, metalness: 0.08}),
  );
  const splashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const buildWhaleMesh = (): THREE.Group => {
    const wg = new THREE.Group();
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(2.4, 9.5, 8, 12)), whaleMat);
    torso.rotation.x = Math.PI / 2;
    const belly = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.4, 9.0)), whaleBellyMat);
    belly.position.set(0, -1.6, -0.4);
    const tailStock = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 6.2, 10)), whaleMat);
    tailStock.rotation.x = Math.PI / 2;
    tailStock.position.set(0, 0.2, 7.6);
    const fluke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.38, 2.4)), whaleMat);
    fluke.position.set(0, 0.2, 10.6);
    const pecL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.34, 1.8)), whaleMat);
    pecL.position.set(-4.2, -0.6, -1.4);
    pecL.rotation.set(0, 0.36, 0.22);
    const pecR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.34, 1.8)), whaleMat);
    pecR.position.set(4.2, -0.6, -1.4);
    pecR.rotation.set(0, -0.36, -0.22);
    wg.add(torso, belly, tailStock, fluke, pecL, pecR);
    return wg;
  };

  const whales: WhaleAgent[] = [
    {
      group: buildWhaleMesh(),
      splashRing: new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.5, 11.5, 24)), splashMat.clone()),
      baseX: 920,
      baseZ: -210,
      heading: 0.45,
      period: 18,
      phase: 1.5,
      scale: 1.25,
    },
    {
      group: buildWhaleMesh(),
      splashRing: new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.5, 11.5, 24)), splashMat.clone()),
      baseX: 840,
      baseZ: 540,
      heading: -0.7,
      period: 22,
      phase: 10.2,
      scale: 1.05,
    },
  ];
  for (const w of whales) {
    materials.push(w.splashRing.material as THREE.Material);
    w.group.scale.setScalar(w.scale);
    w.splashRing.rotation.x = -Math.PI / 2;
    w.splashRing.position.set(w.baseX, 0.45, w.baseZ);
    group.add(w.group, w.splashRing);
  }

  // Pod of 6 Leaping Dolphins circling between Emerald Key & Solstice Marina
  const dolphinMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.26, metalness: 0.22}),
  );
  const dolphins: DolphinAgent[] = [];
  const dBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.45, 2.2, 6, 8));
  dBodyGeo.rotateX(Math.PI / 2);
  const dFinGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.72, 4));
  const dFlukeGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.14, 0.52));
  for (let i = 0; i < 6; i++) {
    const dg = new THREE.Group();
    const b = new THREE.Mesh(dBodyGeo, dolphinMat);
    const fin = new THREE.Mesh(dFinGeo, dolphinMat);
    fin.position.set(0, 0.55, 0.1);
    fin.rotation.x = -0.3;
    const fl = new THREE.Mesh(dFlukeGeo, dolphinMat);
    fl.position.set(0, 0, 1.45);
    dg.add(b, fin, fl);
    group.add(dg);
    dolphins.push({
      mesh: dg,
      cx: 455,
      cz: -135,
      radius: 56 + (i % 3) * 14,
      angle: (i / 6) * Math.PI * 2,
      speed: 0.22 + (i % 2) * 0.04,
      hopPhase: i * 1.15,
    });
  }

  // =========================================================================
  // 4. RED-ROCK HYDRO DAM CASCADING WATERFALLS & MIST PLUMES (x=-1180, z=920)
  // =========================================================================
  const waterfallMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  const damWaterfalls: THREE.Mesh[] = [];
  const damMists: THREE.Mesh[] = [];
  const fallGeo = trackGeo(new THREE.PlaneGeometry(11, 76));
  const mistGeo = trackGeo(new THREE.IcosahedronGeometry(11, 1));
  for (let i = -1; i <= 1; i++) {
    const fall = new THREE.Mesh(fallGeo, waterfallMat);
    fall.position.set(-1180 + 36, 36, 920 + i * 32);
    fall.rotation.y = Math.PI / 2;
    fall.rotation.x = -0.28;
    group.add(fall);
    damWaterfalls.push(fall);

    const mist = new THREE.Mesh(mistGeo, mistMat);
    mist.position.set(-1180 + 50, 8, 920 + i * 32);
    mist.scale.set(1.4, 0.75, 1.5);
    group.add(mist);
    damMists.push(mist);
  }

  // =========================================================================
  // 5. NORTH POINT LIGHTHOUSE 360° ROTATING VOLUMETRIC SEARCHLIGHT BEAM (Fixed Focal Orientation)
  // =========================================================================
  const beamPivot = new THREE.Group();
  // Positioned dead-center inside North Point Lighthouse lantern room (y = 46.0)
  beamPivot.position.set(340, 46.0, -670);

  // Narrow 1.35m focal aperture at bottom (y = -145) flaring out to wide 24m beam at top (y = +145).
  // Rotating +PI/2 around X puts narrow focus at z = -145 and wide end at z = +145; translating +145
  // anchors the bright narrow focal point right at the Fresnel lens (z = 0) fanning OUTWARD to z = +290!
  const beamGeo = trackGeo(new THREE.CylinderGeometry(24, 1.35, 290, 20, 8, true));
  {
    const pos = beamGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // y runs from -145 (focal lens) to +145 (far outer spread)
      const t = THREE.MathUtils.clamp((pos.getY(i) + 145) / 290, 0, 1);
      const fade = Math.pow(1 - t, 1.85);
      colors[i * 3] = 1.0 * fade;
      colors[i * 3 + 1] = 0.95 * fade;
      colors[i * 3 + 2] = 0.76 * fade;
    }
    beamGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 145);

  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  beamA.rotation.x = 0.045; // Subtle downward sweep toward shipping lanes
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beamB.rotation.x = 0.045;

  // Bright glowing Fresnel lens core at the exact focal origin
  const fresnelCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.1, 12, 10)),
    trackMat(new THREE.MeshBasicMaterial({color: 0xfffbeb})),
  );
  beamPivot.add(fresnelCore, beamA, beamB);
  group.add(beamPivot);

  // =========================================================================
  // 6. HARBOR CELEBRATION FIREWORKS BATTERY (Off Solstice Marina, x=305, z=-150)
  // =========================================================================
  const fireworksBarge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(16, 2.2, 16)),
    hullDarkMat,
  );
  fireworksBarge.position.set(310, 1.1, -155);
  group.add(fireworksBarge);

  const fireworkColors = [0x38bdf8, 0xf43f5e, 0xfacc15, 0x34d399, 0xc084fc];
  const fireworks: FireworkShell[] = [];
  const rocketGeo = trackGeo(new THREE.SphereGeometry(0.95, 6, 6));
  const PARTICLES_PER_SHELL = 46;

  for (let i = 0; i < 4; i++) {
    const col = new THREE.Color(fireworkColors[i % fireworkColors.length]);
    const rMat = trackMat(new THREE.MeshBasicMaterial({color: col}));
    const rocket = new THREE.Mesh(rocketGeo, rMat);
    rocket.visible = false;

    const dirs = new Float32Array(PARTICLES_PER_SHELL * 3);
    const pos = new Float32Array(PARTICLES_PER_SHELL * 3);
    for (let p = 0; p < PARTICLES_PER_SHELL; p++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const spd = 18 + rng() * 24;
      dirs[p * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      dirs[p * 3 + 1] = Math.cos(phi) * spd;
      dirs[p * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
    }
    const bGeo = trackGeo(new THREE.BufferGeometry());
    bGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const bMat = trackMat(
      new THREE.PointsMaterial({
        color: col,
        size: 3.4,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const burstPoints = new THREE.Points(bGeo, bMat);
    burstPoints.frustumCulled = false;
    burstPoints.visible = false;
    group.add(rocket, burstPoints);

    fireworks.push({
      rocket,
      burstPoints,
      burstMat: bMat,
      burstGeo: bGeo,
      baseDirs: dirs,
      originX: 304 + (i - 1.5) * 4,
      originZ: -155 + ((i % 2) * 5 - 2.5),
      peakY: 96 + i * 16,
      timer: i * 1.9,
      cycleDur: 7.4 + (i % 2) * 1.3,
      color: col,
    });
  }

  // =========================================================================
  // 7. BOBBING ILLUMINATED HARBOR CHANNEL BUOYS + MOJAVE JETS + SUBURBAN EXTRAS
  // =========================================================================
  const buoyCoords: [number, number, boolean][] = [
    [255, 190, true],
    [290, 190, false],
    [265, 290, true],
    [310, 290, false],
    [275, 390, true],
    [325, 390, false],
    [540, -140, true],
    [540, -180, false],
    [1180, 190, true],
    [1180, 325, false],
    [1640, -1240, true],
    [1760, -1240, false],
  ];
  const buoyBaseGeo = trackGeo(new THREE.CylinderGeometry(1.1, 1.8, 3.8, 8));
  const buoyLightGeo = trackGeo(new THREE.SphereGeometry(0.62, 8, 8));
  const buoyRedMat = trackMat(new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.45}));
  const buoyGreenMat = trackMat(new THREE.MeshStandardMaterial({color: 0x16a34a, roughness: 0.45}));
  const buoyRedGlow = trackMat(new THREE.MeshBasicMaterial({color: 0xf87171}));
  const buoyGreenGlow = trackMat(new THREE.MeshBasicMaterial({color: 0x4ade80}));
  const buoyMeshes: {group: THREE.Group; phase: number}[] = [];

  for (let i = 0; i < buoyCoords.length; i++) {
    const [bx, bz, isRed] = buoyCoords[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.8, bz);
    const body = new THREE.Mesh(buoyBaseGeo, isRed ? buoyRedMat : buoyGreenMat);
    const lamp = new THREE.Mesh(buoyLightGeo, isRed ? buoyRedGlow : buoyGreenGlow);
    lamp.position.y = 2.4;
    bg.add(body, lamp);
    group.add(bg);
    buoyMeshes.push({group: bg, phase: i * 0.85});
  }

  // Mojave Proving Grounds: 3 Sleek Parked Stealth Prototype Jets on the Mesa Apron (x=-1920, y=56.1, z=-260)
  {
    const jetMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.42, metalness: 0.62}),
    );
    const jetGlass = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0ea5e9, roughness: 0.14, metalness: 0.88}),
    );
    const jetBodyParts: THREE.BufferGeometry[] = [];
    const fuse = new THREE.ConeGeometry(1.2, 13, 6);
    fuse.rotateX(-Math.PI / 2);
    jetBodyParts.push(fuse);
    const delta = new THREE.BoxGeometry(9.2, 0.28, 4.6);
    delta.translate(0, -0.1, 1.8);
    jetBodyParts.push(delta);
    const tailL = new THREE.BoxGeometry(0.24, 2.2, 2.2);
    tailL.rotateZ(0.32);
    tailL.translate(-1.3, 1.0, 4.4);
    jetBodyParts.push(tailL);
    const tailR = new THREE.BoxGeometry(0.24, 2.2, 2.2);
    tailR.rotateZ(-0.32);
    tailR.translate(1.3, 1.0, 4.4);
    jetBodyParts.push(tailR);
    const mergedJetGeo = trackGeo(BufferGeometryUtils.mergeGeometries(jetBodyParts, false));
    jetBodyParts.forEach((g) => g.dispose());
    const canopyGeo = trackGeo(new THREE.SphereGeometry(0.85, 8, 6));
    canopyGeo.scale(0.85, 0.65, 2.4);

    for (let i = 0; i < 3; i++) {
      const jg = new THREE.Group();
      jg.position.set(-1932, 57.4, -335 + i * 36);
      jg.rotation.y = Math.PI * 0.5;
      const body = new THREE.Mesh(mergedJetGeo, jetMat);
      body.castShadow = true;
      const canopy = new THREE.Mesh(canopyGeo, jetGlass);
      canopy.position.set(0, 0.72, -1.6);
      jg.add(body, canopy);
      group.add(jg);
    }
  }

  // Palm Cape Resort Beach Tiki Cabanas & Beach Volleyball Court (x=1720, y=5.5, z=-1420)
  {
    const thatchMat = trackMat(new THREE.MeshStandardMaterial({color: 0xd4a373, roughness: 0.92}));
    const poleMat = trackMat(new THREE.MeshStandardMaterial({color: 0x78350f, roughness: 0.85}));
    const roofGeo = trackGeo(new THREE.ConeGeometry(4.2, 2.2, 7));
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 6));
    const cabanaOffsets: [number, number][] = [
      [-86, 48],
      [-64, 64],
      [-42, 78],
      [48, 72],
      [74, 54],
      [92, 30],
    ];
    for (const [ox, oz] of cabanaOffsets) {
      const cg = new THREE.Group();
      cg.position.set(1720 + ox, 5.4, -1420 + oz);
      const roof = new THREE.Mesh(roofGeo, thatchMat);
      roof.position.y = 4.2;
      cg.add(roof);
      for (const sx of [-1.8, 1.8]) {
        for (const sz of [-1.8, 1.8]) {
          const p = new THREE.Mesh(postGeo, poleMat);
          p.position.set(sx, 1.7, sz);
          cg.add(p);
        }
      }
      group.add(cg);
    }
  }

  // =========================================================================
  // 8. POST-STORM SHIMMERING 3D RAINBOW ARCH + LOW-ALTITUDE SEA-SPRAY RING
  // =========================================================================
  const rainbowGroup = new THREE.Group();
  rainbowGroup.position.set(490, -18, -95);
  rainbowGroup.rotation.y = 0.55;
  const rainbowBands = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x6366f1, 0xa855f7];
  const rainbowMats: THREE.MeshBasicMaterial[] = [];
  rainbowBands.forEach((hex, idx) => {
    const r = 345 - idx * 5.2;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const arc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 2.7, 6, 48, Math.PI)), mat);
    rainbowGroup.add(arc);
    rainbowMats.push(mat);
  });
  rainbowGroup.visible = false;
  group.add(rainbowGroup);

  // Low-Altitude Ocean Downwash Sea-Spray Ring (tracks beneath aircraft when skimming waves!)
  const downwashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const downwashOuter = new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.0, 12.5, 24)), downwashMat);
  downwashOuter.rotation.x = -Math.PI / 2;
  downwashOuter.visible = false;
  group.add(downwashOuter);

  let rainbowTimer = 0;
  let coasterProgress = 0;
  let highDetail = true;

  const triggerPostStormRainbow = () => {
    rainbowTimer = 38;
  };

  const setQuality = (q: GraphicsQuality) => {
    highDetail = q !== 'low';
    for (const d of dolphins) {
      d.mesh.visible = q !== 'low';
    }
    for (const f of fireworks) {
      f.burstPoints.visible = false;
    }
  };

  const update = (
    dt: number,
    elapsed: number,
    aircraftPos: THREE.Vector3,
    weather: ActiveWeather,
    tod: TimeOfDay,
  ) => {
    // 1. Cruise heavy container freighter & tugboat along Azure shipping channel
    const shipOrbit = elapsed * 0.011;
    const fx = 420 + Math.sin(shipOrbit) * 140;
    const fz = 360 + Math.cos(shipOrbit) * 290;
    const fvx = Math.cos(shipOrbit) * 140 * 0.011;
    const fvz = -Math.sin(shipOrbit) * 290 * 0.011;
    const fYaw = Math.atan2(-fvx, -fvz);
    freighterGroup.position.set(fx, Math.sin(elapsed * 0.85) * 0.35, fz);
    freighterGroup.rotation.set(
      Math.sin(elapsed * 0.65) * 0.012,
      fYaw,
      Math.cos(elapsed * 0.72) * 0.018,
    );

    const aheadX = -Math.sin(fYaw);
    const aheadZ = -Math.cos(fYaw);
    tugGroup.position.set(
      fx + aheadX * 92 + aheadZ * 18,
      Math.sin(elapsed * 1.45) * 0.28,
      fz + aheadZ * 92 - aheadX * 18,
    );
    tugGroup.rotation.set(0, fYaw, Math.sin(elapsed * 1.5) * 0.04);

    // Rising smokestack puffs
    for (let i = 0; i < funnelPuffs.length; i++) {
      const pT = ((elapsed * 0.42 + i / funnelPuffs.length) % 1);
      const puff = funnelPuffs[i];
      puff.position.set(Math.sin(elapsed + i) * pT * 4.5, 33.5 + pT * 24, 49.5 + pT * 16);
      puff.scale.setScalar(0.65 + pT * 2.2);
    }

    // 2. Animate 4-car coastal boardwalk roller coaster train
    coasterProgress = (coasterProgress + dt * 0.095) % 1;
    for (let i = 0; i < coasterCars.length; i++) {
      const tCar = (coasterProgress - i * 0.019 + 1) % 1;
      coasterCurve.getPointAt(tCar, vPos);
      coasterCurve.getTangentAt(tCar, vTan);
      const car = coasterCars[i];
      car.position.copy(vPos);
      vLook.copy(vPos).add(vTan);
      car.lookAt(vLook);
    }

    // 3. Animate breaching humpback whales + ocean splash rings
    for (let i = 0; i < whales.length; i++) {
      const w = whales[i];
      const cycle = ((elapsed + w.phase) % w.period) / w.period;
      // Breach happens cleanly during first 28% of cycle
      if (cycle < 0.28) {
        const u = cycle / 0.28; // 0..1
        const arcY = Math.sin(u * Math.PI) * 16.5 - 3.5;
        const forwardDist = (u - 0.5) * 28;
        const pitch = Math.cos(u * Math.PI) * 0.95;
        w.group.visible = true;
        w.group.position.set(
          w.baseX + Math.sin(w.heading) * forwardDist,
          arcY,
          w.baseZ + Math.cos(w.heading) * forwardDist,
        );
        w.group.rotation.set(-pitch, w.heading, Math.sin(u * Math.PI * 2) * 0.35);

        const splashMatInst = w.splashRing.material as THREE.MeshBasicMaterial;
        const entryOrExit = Math.max(0, 1 - Math.abs(u - 0.14) * 7, 1 - Math.abs(u - 0.88) * 7);
        w.splashRing.visible = entryOrExit > 0.02;
        splashMatInst.opacity = entryOrExit * 0.62;
        w.splashRing.scale.setScalar(0.75 + (1 - entryOrExit) * 1.6);
      } else {
        w.group.visible = false;
        w.splashRing.visible = false;
      }
    }

    // 4. Animate leaping dolphin pod
    if (highDetail) {
      for (let i = 0; i < dolphins.length; i++) {
        const d = dolphins[i];
        d.angle += d.speed * dt;
        const dx = d.cx + Math.cos(d.angle) * d.radius;
        const dz = d.cz + Math.sin(d.angle) * d.radius;
        const leap = Math.sin(elapsed * 2.8 + d.hopPhase);
        const y = leap > -0.15 ? leap * 3.4 - 0.4 : -2.2;
        const yaw = Math.atan2(-Math.sin(d.angle), Math.cos(d.angle));
        const pitch = Math.cos(elapsed * 2.8 + d.hopPhase) * 0.65;
        d.mesh.position.set(dx, y, dz);
        d.mesh.rotation.set(-pitch, yaw, 0);
      }
    }

    // 5. Shimmering Red-Rock Hydro Dam waterfalls & billowing mist
    waterfallMat.opacity = 0.68 + Math.sin(elapsed * 9.5) * 0.1;
    for (let i = 0; i < damMists.length; i++) {
      const pulse = 1 + Math.sin(elapsed * 2.6 + i * 1.4) * 0.14;
      damMists[i].scale.set(1.4 * pulse, 0.78 * pulse, 1.5 * pulse);
      damMists[i].rotation.y = elapsed * 0.4 + i;
    }

    // 6. North Point Lighthouse 360° Volumetric Searchlight Beam
    beamPivot.rotation.y = elapsed * 0.68;
    const beamAlpha =
      tod === 'night'
        ? 0.26
        : tod === 'sunset' || tod === 'dawn'
          ? 0.18
          : weather === 'clear'
            ? 0.07
            : 0.16;
    beamMat.opacity = beamAlpha;

    // 7. Harbor Celebration Fireworks (Active at sunset, night, dawn, and subtle on clear day)
    const showFireworks = highDetail && (tod === 'night' || tod === 'sunset' || tod === 'dawn');
    for (let i = 0; i < fireworks.length; i++) {
      const fw = fireworks[i];
      if (!showFireworks) {
        fw.rocket.visible = false;
        fw.burstPoints.visible = false;
        continue;
      }
      fw.timer = (fw.timer + dt) % fw.cycleDur;
      const launchDur = 1.65;
      const burstDur = 2.6;
      if (fw.timer < launchDur) {
        const u = fw.timer / launchDur;
        fw.rocket.visible = true;
        fw.burstPoints.visible = false;
        fw.rocket.position.set(
          fw.originX + Math.sin(u * 4 + i) * 1.5,
          2.5 + u * (fw.peakY - 2.5),
          fw.originZ,
        );
      } else if (fw.timer < launchDur + burstDur) {
        const bT = fw.timer - launchDur;
        const bNorm = bT / burstDur;
        fw.rocket.visible = false;
        fw.burstPoints.visible = true;
        const posAttr = fw.burstGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const drag = 1 - bNorm * 0.35;
        for (let p = 0; p < PARTICLES_PER_SHELL; p++) {
          arr[p * 3] = fw.originX + fw.baseDirs[p * 3] * bT * drag;
          arr[p * 3 + 1] = fw.peakY + fw.baseDirs[p * 3 + 1] * bT * drag - 4.8 * bT * bT;
          arr[p * 3 + 2] = fw.originZ + fw.baseDirs[p * 3 + 2] * bT * drag;
        }
        posAttr.needsUpdate = true;
        fw.burstMat.opacity = Math.max(0, 1 - bNorm * bNorm);
      } else {
        fw.rocket.visible = false;
        fw.burstPoints.visible = false;
      }
    }

    // 8. Bobbing Harbor Buoys
    for (let i = 0; i < buoyMeshes.length; i++) {
      const bm = buoyMeshes[i];
      bm.group.position.y = 0.72 + Math.sin(elapsed * 2.1 + bm.phase) * 0.32;
      bm.group.rotation.z = Math.sin(elapsed * 1.6 + bm.phase) * 0.12;
      bm.group.rotation.x = Math.cos(elapsed * 1.4 + bm.phase) * 0.09;
    }

    // 9. Post-Storm Shimmering Rainbow Arch
    if (rainbowTimer > 0 && weather === 'clear' && tod !== 'night') {
      rainbowTimer = Math.max(0, rainbowTimer - dt);
      const fadeIn = Math.min(1, (38 - rainbowTimer) / 3.5);
      const fadeOut = Math.min(1, rainbowTimer / 5.5);
      const alpha = fadeIn * fadeOut * 0.24;
      rainbowGroup.visible = alpha > 0.005;
      for (let i = 0; i < rainbowMats.length; i++) {
        rainbowMats[i].opacity = alpha;
      }
    } else {
      rainbowGroup.visible = false;
      if (weather === 'light_rain') rainbowTimer = 0;
    }

    // 10. Low-Altitude Ocean Downwash Sea-Spray Ring beneath Player VTOL
    const overOcean = aircraftPos.x > 185 || aircraftPos.z > 670 || aircraftPos.z < -830;
    if (overOcean && aircraftPos.y < 26 && aircraftPos.y > 1.5) {
      const proximity = 1 - (aircraftPos.y - 2) / 24;
      downwashOuter.visible = true;
      downwashOuter.position.set(aircraftPos.x, 0.52, aircraftPos.z);
      const s = 0.65 + proximity * 1.25 + Math.sin(elapsed * 18) * 0.08;
      downwashOuter.scale.setScalar(s);
      downwashMat.opacity = THREE.MathUtils.clamp(proximity * 0.45, 0, 0.45);
    } else {
      downwashOuter.visible = false;
    }
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    update,
    setQuality,
    triggerPostStormRainbow,
    dispose,
  };
}
