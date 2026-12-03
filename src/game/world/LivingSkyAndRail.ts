import * as THREE from 'three';
import type {GraphicsQuality, TimeOfDay} from '../types';

export interface LivingSkyAndRailHandle {
  update: (dt: number, elapsed: number, tod: TimeOfDay) => void;
  setQuality: (q: GraphicsQuality) => void;
  setDispatchBeacon: (
    pos: THREE.Vector3 | null,
    colorHex?: number,
    showRescueBoat?: boolean,
  ) => void;
  triggerRescueFlare: (originPos: THREE.Vector3, targetPos: THREE.Vector3) => void;
  dispose: () => void;
}

interface BirdAgent {
  group: THREE.Group;
  wingL: THREE.Object3D;
  wingR: THREE.Object3D;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  alt: number;
  angle: number;
  speed: number;
  flapSpeed: number;
  phase: number;
  isEagle: boolean;
}

/**
 * Adds vibrant coastal transit, rooftop life, soaring wildlife, night sky-beams,
 * and interactive Free-Flight Dispatch beacons + deployable rescue smoke flares:
 *  - Elevated Waterfront Maglev Monorail viaduct & animated 5-car bullet train
 *  - Rooftop Helipad Lounge Decks + animated signal marshals waving glowing wands
 *  - V-formation coastal pelicans & thermal-soaring Sierra/Alpine golden eagles
 *  - Downtown rooftop sweeping night searchlight sky-beams
 *  - Dynamic Free-Flight Dispatch AR world beacon, stranded boat, and red smoke flare
 */
export function createLivingSkyAndRail(parentGroup: THREE.Group): LivingSkyAndRailHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_living_sky_and_rail';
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

  // =========================================================================
  // 1. ELEVATED WATERFRONT MAGLEV MONORAIL VIADUCT & 5-CAR BULLET TRAIN
  //    Runs along scenic waterfront avenue at x = 136, y = 14.5, z = -560..+240
  // =========================================================================
  const railX = 136;
  const railY = 14.5;
  const railMinZ = -560;
  const railMaxZ = 240;
  const railLen = railMaxZ - railMinZ;
  const railMidZ = (railMinZ + railMaxZ) * 0.5;

  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xd8e0ea, roughness: 0.72, metalness: 0.12}),
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.44, metalness: 0.72}),
  );
  const railGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const trainBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.65,
      roughness: 0.2,
      clearcoat: 0.9,
    }),
  );
  const trainStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.55,
      roughness: 0.26,
    }),
  );
  const trainWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.7,
    }),
  );
  const headlightMat = trackMat(new THREE.MeshBasicMaterial({color: 0xfffbeb}));
  const taillightMat = trackMat(new THREE.MeshBasicMaterial({color: 0xef4444}));

  // Continuous sleek concrete guideway box beam + luminous cyan maglev induction strip
  const guidewayBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 1.8, railLen)),
    concreteMat,
  );
  guidewayBeam.position.set(railX, railY - 1.1, railMidZ);
  guidewayBeam.receiveShadow = true;
  group.add(guidewayBeam);

  for (const sx of [-1.74, 1.74]) {
    const strip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.34, railLen)),
      railGlowMat,
    );
    strip.position.set(railX + sx, railY - 0.6, railMidZ);
    group.add(strip);
  }

  // Sculpted concrete T-piers supporting the viaduct every 40m (InstancedMesh)
  const pierCount = Math.floor(railLen / 40) + 1;
  const pierColGeo = trackGeo(new THREE.BoxGeometry(1.9, 10.6, 2.4));
  const pierCapGeo = trackGeo(new THREE.BoxGeometry(4.8, 1.1, 3.0));
  const pierColInst = new THREE.InstancedMesh(pierColGeo, concreteMat, pierCount);
  const pierCapInst = new THREE.InstancedMesh(pierCapGeo, concreteMat, pierCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pierCount; i++) {
    const pz = railMinZ + i * 40;
    dummy.position.set(railX, 8.6, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pierColInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(railX, railY - 2.3, pz);
    dummy.updateMatrix();
    pierCapInst.setMatrixAt(i, dummy.matrix);
  }
  pierColInst.instanceMatrix.needsUpdate = true;
  pierCapInst.instanceMatrix.needsUpdate = true;
  group.add(pierColInst, pierCapInst);

  // 2 Futuristic Glass Canopy Monorail Stations (North Promenade & South Waterfront)
  const glassCanopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      metalness: 0.25,
      roughness: 0.12,
      transparent: true,
      opacity: 0.48,
    }),
  );
  for (const stZ of [-390, 95]) {
    const stGroup = new THREE.Group();
    stGroup.position.set(railX, railY - 1.2, stZ);
    const plat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 0.8, 44)), concreteMat);
    plat.position.y = 0.2;
    const archRoof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(6.2, 6.2, 44, 14, 1, true, 0, Math.PI)),
      glassCanopyMat,
    );
    archRoof.rotation.x = Math.PI / 2;
    archRoof.rotation.z = Math.PI / 2;
    archRoof.position.y = 1.6;
    const trimRing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.8, 0.28, 44.4)), railGlowMat);
    trimRing.position.y = 0.65;
    stGroup.add(plat, archRoof, trimRing);
    group.add(stGroup);
  }

  // Animated 5-car sleek aerodynamic Maglev Bullet Train
  const trainGroup = new THREE.Group();
  trainGroup.position.set(railX, railY + 1.15, railMidZ);
  const carLen = 11.4;
  const carGap = 0.55;
  const carBodyGeo = trackGeo(new THREE.BoxGeometry(3.2, 2.7, carLen));
  const carStripeGeo = trackGeo(new THREE.BoxGeometry(3.28, 0.42, carLen + 0.04));
  const carWinGeo = trackGeo(new THREE.BoxGeometry(3.26, 0.92, carLen * 0.84));
  const noseGeo = trackGeo(new THREE.ConeGeometry(1.62, 5.2, 12));
  noseGeo.scale(1.0, 0.84, 1.0);

  for (let c = 0; c < 5; c++) {
    const cz = (c - 2) * (carLen + carGap);
    const car = new THREE.Mesh(carBodyGeo, trainBodyMat);
    car.position.z = cz;
    const stripe = new THREE.Mesh(carStripeGeo, trainStripeMat);
    stripe.position.set(0, -0.58, cz);
    const win = new THREE.Mesh(carWinGeo, trainWindowMat);
    win.position.set(0, 0.35, cz);
    trainGroup.add(car, stripe, win);
  }
  // Aerodynamic nose & tail cones
  const noseFwd = new THREE.Mesh(noseGeo, trainBodyMat);
  noseFwd.rotation.x = Math.PI / 2;
  noseFwd.position.set(0, -0.15, 2 * (carLen + carGap) + carLen * 0.5 + 2.5);
  const noseAft = new THREE.Mesh(noseGeo, trainBodyMat);
  noseAft.rotation.x = -Math.PI / 2;
  noseAft.position.set(0, -0.15, -2 * (carLen + carGap) - carLen * 0.5 - 2.5);

  const headLightFwd = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.32, 0.3)), headlightMat);
  headLightFwd.position.set(0, -0.35, noseFwd.position.z + 1.4);
  const headLightAft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.32, 0.3)), taillightMat);
  headLightAft.position.set(0, -0.35, noseAft.position.z - 1.4);

  trainGroup.add(noseFwd, noseAft, headLightFwd, headLightAft);
  group.add(trainGroup);

  // =========================================================================
  // 2. ROOFTOP HELIPAD LOUNGE DECKS + ANIMATED SIGNAL MARSHAL CREW
  // =========================================================================
  const marshals: {armL: THREE.Group; armR: THREE.Group; phase: number}[] = [];
  const woodDeckMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x9c6b43, roughness: 0.78, metalness: 0.04}),
  );
  const vestMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    }),
  );
  const suitMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.7}),
  );
  const wandMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xff5a1f}),
  );

  // Placed neatly beside pad rims (zero interference with landing disc center!)
  const loungeSites: [number, number, number, number][] = [
    [120 - 22, 12.2, 10 - 15, 0.6], // Skyline Hangar Pad
    [-55 + 19, 138.2, -70 - 12, -0.8], // Meridian Tower Spire
    [665 - 23, 16.2, -55 + 14, 1.2], // Emerald Key Resort
  ];

  const pergolaPostGeo = trackGeo(new THREE.BoxGeometry(0.28, 3.4, 0.28));
  const chairGeo = trackGeo(new THREE.BoxGeometry(1.2, 0.75, 1.2));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.65, 1.05, 0.38));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 8));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.95, 0.26));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.75, 0.18));
  const wandGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 6));

  loungeSites.forEach(([lx, ly, lz, rotY], idx) => {
    const site = new THREE.Group();
    site.position.set(lx, ly, lz);
    site.rotation.y = rotY;

    // Modern timber lounge patio deck + glass pergola canopy
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.35, 6.2)), woodDeckMat);
    deck.position.y = 0.18;
    site.add(deck);

    for (const px of [-3.6, 3.6]) {
      for (const pz of [-2.5, 2.5]) {
        const post = new THREE.Mesh(pergolaPostGeo, darkSteelMat);
        post.position.set(px, 1.9, pz);
        site.add(post);
      }
    }
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.14, 5.8)), glassCanopyMat);
    roof.position.y = 3.65;
    site.add(roof);

    // 3 Lounge chairs
    for (let c = -1; c <= 1; c++) {
      const ch = new THREE.Mesh(chairGeo, trainBodyMat);
      ch.position.set(c * 2.1, 0.72, -1.2);
      site.add(ch);
    }

    // Animated Signal Marshal standing at edge of deck waving twin glowing orange wands
    const marshal = new THREE.Group();
    marshal.position.set(0, 0.35, 2.8);

    const torso = new THREE.Mesh(torsoGeo, vestMat);
    torso.position.y = 1.45;
    const head = new THREE.Mesh(headGeo, trainBodyMat);
    head.position.y = 2.25;
    const legL = new THREE.Mesh(legGeo, suitMat);
    legL.position.set(-0.18, 0.48, 0);
    const legR = new THREE.Mesh(legGeo, suitMat);
    legR.position.set(0.18, 0.48, 0);

    const armL = new THREE.Group();
    armL.position.set(-0.45, 1.85, 0);
    const armLMesh = new THREE.Mesh(armGeo, suitMat);
    armLMesh.position.y = 0.35;
    const wandL = new THREE.Mesh(wandGeo, wandMat);
    wandL.position.y = 0.92;
    armL.add(armLMesh, wandL);

    const armR = new THREE.Group();
    armR.position.set(0.45, 1.85, 0);
    const armRMesh = new THREE.Mesh(armGeo, suitMat);
    armRMesh.position.y = 0.35;
    const wandR = new THREE.Mesh(wandGeo, wandMat);
    wandR.position.y = 0.92;
    armR.add(armRMesh, wandR);

    marshal.add(torso, head, legL, legR, armL, armR);
    site.add(marshal);
    group.add(site);

    marshals.push({armL, armR, phase: idx * 1.4});
  });

  // =========================================================================
  // 3. FLOCKS OF COASTAL PELICANS & SOARING MOUNTAIN EAGLES
  // =========================================================================
  const birds: BirdAgent[] = [];
  const pelicanWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.72}),
  );
  const pelicanBillMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.5}),
  );
  const eagleBodyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x452815, roughness: 0.85}),
  );
  const eagleHeadMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.75}),
  );

  const birdBodyGeo = trackGeo(new THREE.ConeGeometry(0.42, 2.2, 6));
  birdBodyGeo.rotateX(Math.PI / 2);
  const birdWingGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.08, 0.85));
  const eagleWingGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.1, 1.15));

  const spawnBird = (cfg: {
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    alt: number;
    angle: number;
    speed: number;
    isEagle: boolean;
    phase: number;
  }) => {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(birdBodyGeo, cfg.isEagle ? eagleBodyMat : pelicanWhiteMat);
    if (cfg.isEagle) body.scale.setScalar(1.45);
    bGroup.add(body);

    const head = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(cfg.isEagle ? 0.42 : 0.3, 6, 6)),
      cfg.isEagle ? eagleHeadMat : pelicanWhiteMat,
    );
    head.position.z = cfg.isEagle ? 1.55 : 1.15;
    bGroup.add(head);

    if (!cfg.isEagle) {
      const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.9, 5)), pelicanBillMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.08, 1.75);
      bGroup.add(beak);
    }

    const wingGeo = cfg.isEagle ? eagleWingGeo : birdWingGeo;
    const wingMat = cfg.isEagle ? eagleBodyMat : pelicanWhiteMat;
    const halfSpan = cfg.isEagle ? 2.1 : 1.3;

    const wingL = new THREE.Group();
    const wLMesh = new THREE.Mesh(wingGeo, wingMat);
    wLMesh.position.x = -halfSpan;
    wingL.add(wLMesh);

    const wingR = new THREE.Group();
    const wRMesh = new THREE.Mesh(wingGeo, wingMat);
    wRMesh.position.x = halfSpan;
    wingR.add(wRMesh);

    bGroup.add(wingL, wingR);
    group.add(bGroup);

    birds.push({
      group: bGroup,
      wingL,
      wingR,
      cx: cfg.cx,
      cz: cfg.cz,
      rx: cfg.rx,
      rz: cfg.rz,
      alt: cfg.alt,
      angle: cfg.angle,
      speed: cfg.speed,
      flapSpeed: cfg.isEagle ? 1.8 : 4.2,
      phase: cfg.phase,
      isEagle: cfg.isEagle,
    });
  };

  // 2 V-formation flocks of Coastal Pelicans skimming Azure Bay
  for (let f = 0; f < 2; f++) {
    const fCx = f === 0 ? 345 : 510;
    const fCz = f === 0 ? -120 : 140;
    for (let i = 0; i < 5; i++) {
      const offsetAng = -i * 0.055;
      const offsetR = (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 9;
      spawnBird({
        cx: fCx,
        cz: fCz,
        rx: 145 + offsetR,
        rz: 185 + offsetR,
        alt: 18 + f * 7 + (i % 2) * 1.5,
        angle: f * 2.4 + offsetAng,
        speed: 0.19,
        isEagle: false,
        phase: i * 0.8 + f,
      });
    }
  }

  // 4 Soaring Golden Eagles wheeling high over Sierra Ridge & Snow-Peak
  const eagleConfigs: [number, number, number, number, number][] = [
    [-710, -95, 145, 130, 142],
    [-640, -180, 120, 160, 165],
    [-860, -1180, 165, 145, 224],
    [-1120, 860, 180, 150, 154],
  ];
  eagleConfigs.forEach(([cx, cz, rx, rz, alt], i) => {
    spawnBird({
      cx,
      cz,
      rx,
      rz,
      alt,
      angle: i * 1.6,
      speed: i % 2 === 0 ? 0.14 : -0.13,
      isEagle: true,
      phase: i * 1.9,
    });
  });

  // =========================================================================
  // 4. DOWNTOWN ROOFTOP VOLUMETRIC NIGHT SKY-BEAMS (6 Sweeping Searchlights)
  // =========================================================================
  const skyBeams: {pivot: THREE.Group; phase: number; speed: number}[] = [];
  const skyBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const skyBeamGeo = trackGeo(new THREE.ConeGeometry(16, 260, 12, 1, true));
  skyBeamGeo.translate(0, 130, 0);

  const skyBeamCoords: [number, number, number][] = [
    [-55, 138, -70],
    [-140, 102, -210],
    [-190, 152, -620],
    [-25, 92, 48],
    [42, 74, -120],
    [665, 18, -55],
  ];
  skyBeamCoords.forEach(([bx, by, bz], i) => {
    const pivot = new THREE.Group();
    pivot.position.set(bx, by, bz);
    const beam = new THREE.Mesh(skyBeamGeo, skyBeamMat);
    pivot.add(beam);
    pivot.visible = false;
    group.add(pivot);
    skyBeams.push({pivot, phase: i * 1.15, speed: 0.42 + (i % 3) * 0.11});
  });

  // =========================================================================
  // 5. LIVE FREE-FLIGHT DISPATCH BEACON, STRANDED RESCUE BOAT & SMOKE FLARE
  // =========================================================================
  const dispatchGroup = new THREE.Group();
  dispatchGroup.visible = false;
  const dispatchBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const dispatchRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const dispatchColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 14, 240, 16, 1, true)),
    dispatchBeamMat,
  );
  dispatchColumn.position.y = 120;
  const dispatchRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(18, 0.9, 10, 32)),
    dispatchRingMat,
  );
  dispatchRing.rotation.x = Math.PI / 2;
  dispatchRing.position.y = 12;
  dispatchGroup.add(dispatchColumn, dispatchRing);

  // Stranded coastal rescue boat (only visible during Sea Rescue dispatch)
  const rescueBoat = new THREE.Group();
  const boatHull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.2, 2.1, 13.5)),
    trackMat(new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.4})),
  );
  boatHull.position.y = 0.8;
  const boatStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.4, 0.65, 13.6)),
    trackMat(new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.35})),
  );
  boatStripe.position.y = 1.65;
  const boatCabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.2, 5.2)), darkSteelMat);
  boatCabin.position.set(0, 2.8, -1.2);
  rescueBoat.add(boatHull, boatStripe, boatCabin);
  rescueBoat.visible = false;
  dispatchGroup.add(rescueBoat);
  group.add(dispatchGroup);

  // Deployable animated Coast Guard Red Smoke Flare + rising crimson smoke plume
  const flareGroup = new THREE.Group();
  flareGroup.visible = false;
  const flareCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.4, 10, 10)),
    trackMat(new THREE.MeshBasicMaterial({color: 0xff3b30})),
  );
  flareGroup.add(flareCore);
  const flareSmokeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d4f,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const flarePuffs: THREE.Mesh[] = [];
  const flarePuffGeo = trackGeo(new THREE.DodecahedronGeometry(2.8, 1));
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Mesh(flarePuffGeo, flareSmokeMat);
    flareGroup.add(p);
    flarePuffs.push(p);
  }
  group.add(flareGroup);

  let flareAge = -1;
  const flareStart = new THREE.Vector3();
  const flareTarget = new THREE.Vector3();

  const setDispatchBeacon: LivingSkyAndRailHandle['setDispatchBeacon'] = (
    pos,
    colorHex = 0xf59e0b,
    showRescueBoat = false,
  ) => {
    if (!pos) {
      dispatchGroup.visible = false;
      rescueBoat.visible = false;
      return;
    }
    dispatchGroup.visible = true;
    dispatchGroup.position.copy(pos);
    dispatchBeamMat.color.setHex(colorHex);
    dispatchRingMat.color.setHex(colorHex);
    rescueBoat.visible = showRescueBoat;
  };

  const triggerRescueFlare: LivingSkyAndRailHandle['triggerRescueFlare'] = (
    originPos,
    targetPos,
  ) => {
    flareStart.copy(originPos);
    flareTarget.copy(targetPos);
    flareTarget.y = Math.max(0.8, targetPos.y);
    flareAge = 0;
    flareGroup.visible = true;
  };

  let quality: GraphicsQuality = 'high';
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    const maxBirds = q === 'low' ? 6 : q === 'medium' ? 10 : birds.length;
    for (let i = 0; i < birds.length; i++) {
      birds[i].group.visible = i < maxBirds;
    }
  };

  const update = (dt: number, elapsed: number, tod: TimeOfDay) => {
    const isNight = tod === 'night';
    const isSunset = tod === 'sunset';

    // 1. Animate 5-Car Maglev Monorail gliding smoothly north-south along the coast
    const cycle = (elapsed * 0.055) % 2; // 0..1 forward, 1..2 reverse
    const rawU = cycle <= 1 ? cycle : 2 - cycle;
    // Smooth cosine ease-in-out at both terminal stations
    const smoothU = 0.5 - 0.5 * Math.cos(rawU * Math.PI);
    trainGroup.position.z = railMinZ + 45 + smoothU * (railLen - 90);
    const goingSouth = cycle <= 1;
    headlightMat.color.setHex(goingSouth ? 0xfffbeb : 0xef4444);
    taillightMat.color.setHex(goingSouth ? 0xef4444 : 0xfffbeb);
    railGlowMat.emissiveIntensity = isNight ? 2.1 : isSunset ? 1.55 : 0.9;
    trainWindowMat.emissiveIntensity = isNight ? 1.6 : isSunset ? 1.1 : 0.38;

    // 2. Animate Rooftop Helipad Signal Marshals waving twin orange wands
    for (let i = 0; i < marshals.length; i++) {
      const m = marshals[i];
      const wave = Math.sin(elapsed * 4.6 + m.phase) * 0.65;
      m.armL.rotation.z = 0.72 + wave;
      m.armR.rotation.z = -0.72 - wave;
    }

    // 3. Animate Flocks of Coastal Pelicans & Thermal-Soaring Golden Eagles
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      if (!b.group.visible) continue;
      b.angle += b.speed * dt;
      const bx = b.cx + Math.cos(b.angle) * b.rx;
      const bz = b.cz + Math.sin(b.angle) * b.rz;
      const vx = -Math.sin(b.angle) * b.rx * b.speed;
      const vz = Math.cos(b.angle) * b.rz * b.speed;
      const yaw = Math.atan2(vx, vz);
      const bob = Math.sin(elapsed * (b.isEagle ? 0.65 : 1.7) + b.phase) * (b.isEagle ? 4.2 : 1.2);
      b.group.position.set(bx, b.alt + bob, bz);
      b.group.rotation.set(0, yaw, b.speed > 0 ? -0.22 : 0.22);

      // Eagles mostly glide with occasional deep wingbeats; pelicans flap steadily
      const flapEnv = b.isEagle
        ? Math.max(0, Math.sin(elapsed * 0.45 + b.phase)) * 0.48
        : 0.56;
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * flapEnv;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }

    // 4. Downtown Rooftop Volumetric Night Searchlight Sky-Beams
    const showBeams = (isNight || isSunset) && quality !== 'low';
    const beamOpacity = isNight ? 0.13 : isSunset ? 0.065 : 0;
    skyBeamMat.opacity = beamOpacity;
    for (let i = 0; i < skyBeams.length; i++) {
      const sb = skyBeams[i];
      sb.pivot.visible = showBeams;
      if (showBeams) {
        sb.pivot.rotation.x = Math.sin(elapsed * sb.speed + sb.phase) * 0.34;
        sb.pivot.rotation.z = Math.cos(elapsed * sb.speed * 0.8 + sb.phase) * 0.34;
      }
    }

    // 5. Animate Live Dispatch Beacon & Stranded Rescue Boat
    if (dispatchGroup.visible) {
      dispatchRing.rotation.z = elapsed * 1.4;
      const s = 1 + Math.sin(elapsed * 3.8) * 0.12;
      dispatchRing.scale.setScalar(s);
      dispatchBeamMat.opacity = 0.18 + Math.sin(elapsed * 4.2) * 0.07;
      if (rescueBoat.visible) {
        rescueBoat.position.y = Math.sin(elapsed * 2.4) * 0.35;
        rescueBoat.rotation.z = Math.sin(elapsed * 1.9) * 0.09;
      }
    }

    // 6. Animate Dropped Coast Guard Red Smoke Flare & Rising Crimson Smoke Plume
    if (flareAge >= 0) {
      flareAge += dt;
      if (flareAge > 14) {
        flareAge = -1;
        flareGroup.visible = false;
      } else {
        const dropT = Math.min(1, flareAge / 1.4);
        const fx = THREE.MathUtils.lerp(flareStart.x, flareTarget.x, dropT);
        const fz = THREE.MathUtils.lerp(flareStart.z, flareTarget.z, dropT);
        const fy = THREE.MathUtils.lerp(flareStart.y, flareTarget.y, dropT * dropT);
        flareGroup.position.set(fx, fy, fz);

        const fadeOut = flareAge > 11 ? 1 - (flareAge - 11) / 3 : 1;
        flareSmokeMat.opacity = 0.56 * fadeOut;
        for (let i = 0; i < flarePuffs.length; i++) {
          const u = (elapsed * 0.36 + i / flarePuffs.length) % 1;
          flarePuffs[i].position.set(
            u * 14 + Math.sin(elapsed * 2 + i) * 1.8,
            1.2 + u * 48,
            u * 8 + Math.cos(elapsed * 1.7 + i) * 1.6,
          );
          flarePuffs[i].scale.setScalar(0.55 + u * 2.9);
        }
      }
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
    setDispatchBeacon,
    triggerRescueFlare,
    dispose,
  };
}
