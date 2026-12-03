import * as THREE from 'three';
import type {GraphicsQuality, TimeOfDay} from '../types';
import type {StaticBoxCollider} from './CoastalCityWorld';

export interface EasterEggsAndAssetsHandle {
  update: (dt: number, elapsed: number, aircraftPos: THREE.Vector3, tod: TimeOfDay) => void;
  getUfoPosition: (out: THREE.Vector3) => THREE.Vector3;
  setQuality: (q: GraphicsQuality) => void;
  dispose: () => void;
}

/**
 * Additional High-Detail 3D Landmarks & Fun Random World Easter Eggs for SKYLINE ZERO:
 *
 * NEW 3D LANDMARKS:
 *  1. Aurelia Natural Ocean Sea Arch ([980, 0, -1060]) — massive 72m sculpted sandstone arch you can fly right through!
 *  2. Downtown Slewing Construction Tower Cranes (2 sites) — animated rotating jibs, sliding trolleys & hoisted steel girders
 *  3. "SKYLINE ZERO" Illuminated Coastal Airship / Blimp — cruising high over Downtown & Stadium with glowing LED banner
 *  4. Sierra Ridge Deep-Space Radio Telescope Array (3 swiveling parabolic dishes)
 *  5. North Point Lighthouse Keeper's Cottage, Stone Gallery & Rising Chimney Smoke
 *
 * FUN RANDOM EASTER EGGS:
 *  1. Eric Lindberry's Horse & 5 Cases of Dog Food at Franklin's House + Eric's "Hellcat Sleeper" Dodge Dakota Pickup
 *     (giant chrome supercharger blower sticking out of the hood + pulsing exhaust smoke!) in Aurelia Palms ([-48, 4.05, 575])
 *  2. Random Roaming Classified UFO / Flying Saucer over Mojave & Snow-Peak (orbiting plasma lights + emerald tractor beam!)
 *  3. Hidden Castaway "SOS" Treasure Island ([1420, 0, 940]) — leaning palm, driftwood "SOS", glowing gold chest & campfire smoke
 *  4. Waving Bigfoot / Sasquatch on Sierra Ridge Overlook Cliff ([-635, 77.5, -142])
 *  5. "Aurelia Nessie" Sea Monster periodically surfacing & diving in North Bay ([440, 0, -860])
 *  6. Giant Harbor Art Rubber Duckie bobbing in Solstice Marina Cove ([278, 0.2, -110]) & Golden Alpine Monolith
 */
export function createEasterEggsAndAssets(
  parentGroup: THREE.Group,
  colliders: StaticBoxCollider[],
  maxAnisotropy = 4,
): EasterEggsAndAssetsHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_easter_eggs_and_assets';
  parentGroup.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // =========================================================================
  // 1. NATURAL OCEAN SEA ARCH (Fly-Through Coastal Stone Bridge at [980, 0, -1060])
  // =========================================================================
  const archSurfRings: THREE.Mesh[] = [];
  {
    const ax = 980;
    const az = -1060;
    const archGroup = new THREE.Group();
    archGroup.position.set(ax, 0, az);
    archGroup.rotation.y = 0.42;

    const sandstoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb97a56,
        roughness: 0.92,
        metalness: 0.04,
        flatShading: true,
      }),
    );
    const darkCliffMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7c533c,
        roughness: 0.94,
        metalness: 0.03,
        flatShading: true,
      }),
    );
    const shrubMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x3f7d45, roughness: 0.9, metalness: 0.02}),
    );
    const foamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );

    // Massive left & right sea-stack abutments (clear 52m wide center channel between them!)
    for (const side of [-1, 1]) {
      const baseRock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16, 26, 44, 9)), darkCliffMat);
      baseRock.position.set(side * 42, 18, 0);
      baseRock.scale.set(1.0, 1.0, 1.35);
      baseRock.castShadow = true;
      baseRock.receiveShadow = true;
      archGroup.add(baseRock);

      const crag = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(14, 1)), sandstoneMat);
      crag.position.set(side * 44, 38, side * 3);
      crag.scale.set(1.15, 0.85, 1.25);
      archGroup.add(crag);

      const foam = new THREE.Mesh(trackGeo(new THREE.RingGeometry(24, 33, 20)), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(side * 42, 0.42, 0);
      archGroup.add(foam);
      archSurfRings.push(foam);
    }

    // Sweeping sculpted natural rock arch spanning overhead (clear height y = 0..38m!)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-42, 34, 0),
      new THREE.Vector3(-24, 48, 2),
      new THREE.Vector3(0, 52, 0),
      new THREE.Vector3(24, 48, -2),
      new THREE.Vector3(42, 34, 0),
    ]);
    const archSpanGeo = trackGeo(new THREE.TubeGeometry(archCurve, 22, 8.8, 7, false));
    const archSpan = new THREE.Mesh(archSpanGeo, sandstoneMat);
    archSpan.scale.set(1, 0.78, 1.28);
    archSpan.castShadow = true;
    archSpan.receiveShadow = true;
    archGroup.add(archSpan);

    // Hardy coastal pine shrubs clinging to the arch crest
    for (const sx of [-28, -8, 14, 34]) {
      const shrub = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(3.4, 0)), shrubMat);
      shrub.position.set(sx, sx === -8 || sx === 14 ? 57.5 : 49, 0);
      shrub.scale.set(1.2, 0.75, 1.1);
      archGroup.add(shrub);
    }

    group.add(archGroup);
    // Solid pillar colliders leaving the wide center fly-through channel 100% open!
    const cosA = Math.cos(0.42);
    const sinA = Math.sin(0.42);
    for (const side of [-1, 1]) {
      const wx = ax + side * 42 * cosA;
      const wz = az - side * 42 * sinA;
      colliders.push({cx: wx, cy: 22, cz: wz, hx: 17, hy: 22, hz: 19});
    }
    colliders.push({cx: ax, cy: 52, cz: az, hx: 24, hy: 6, hz: 11});
  }

  // =========================================================================
  // 2. SLEWING DOWNTOWN CONSTRUCTION TOWER CRANES (2 Active High-Rise Sites)
  // =========================================================================
  const towerCranes: {jib: THREE.Group; trolley: THREE.Group; phase: number}[] = [];
  {
    const craneYellowMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xeab308, roughness: 0.42, metalness: 0.48}),
    );
    const steelDarkMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.5, metalness: 0.72}),
    );
    const concreteBlockMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.85, metalness: 0.08}),
    );
    const redBeaconMat = trackMat(new THREE.MeshBasicMaterial({color: 0xff2233}));
    const glassCabMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.14, metalness: 0.88}),
    );

    const craneSites: [number, number, number][] = [
      [-205, 155, 68],
      [78, -278, 76],
    ];

    craneSites.forEach(([cx, cz, height], idx) => {
      const base = new THREE.Group();
      base.position.set(cx, 4.0, cz);

      // Concrete crane foundation pad + tall lattice mast
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 2.4, 10)), concreteBlockMat);
      pad.position.y = 1.2;
      const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, height, 3.2)), craneYellowMat);
      mast.position.y = height * 0.5;
      mast.castShadow = true;
      base.add(pad, mast);

      // Slewing upper jib assembly
      const jibGroup = new THREE.Group();
      jibGroup.position.y = height;
      const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 3.8, 3.4)), glassCabMat);
      cab.position.set(2.4, -1.2, 2.2);
      const apex = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 11, 4)), craneYellowMat);
      apex.rotation.y = Math.PI / 4;
      apex.position.y = 6.5;
      const mainJib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 2.6, 2.6)), craneYellowMat);
      mainJib.position.set(18, 1.5, 0);
      const counterWeight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 4.2, 3.8)), concreteBlockMat);
      counterWeight.position.set(-13, 1.2, 0);
      const guyFront = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 40, 5)), steelDarkMat);
      guyFront.position.set(20, 6.2, 0);
      guyFront.rotation.z = 1.32;
      const guyBack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 16, 5)), steelDarkMat);
      guyBack.position.set(-7, 6.5, 0);
      guyBack.rotation.z = -1.0;
      const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.85, 6, 6)), redBeaconMat);
      beacon.position.y = 12.6;

      // Sliding trolley + hanging steel girder I-beam
      const trolley = new THREE.Group();
      trolley.position.set(26, 0, 0);
      const cart = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.2, 3.2)), steelDarkMat);
      const wire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 18, 5)), steelDarkMat);
      wire.position.y = -9.5;
      const girder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.4, 14)), steelDarkMat);
      girder.position.y = -18.8;
      trolley.add(cart, wire, girder);

      jibGroup.add(cab, apex, mainJib, counterWeight, guyFront, guyBack, beacon, trolley);
      base.add(jibGroup);
      group.add(base);

      towerCranes.push({jib: jibGroup, trolley, phase: idx * 2.1});
      colliders.push({cx, cy: 4 + height * 0.5, cz, hx: 3.0, hy: height * 0.5, hz: 3.0});
    });
  }

  // =========================================================================
  // 3. "SKYLINE ZERO" ILLUMINATED COASTAL AIRSHIP / BLIMP (Cruising at y = 198m)
  // =========================================================================
  const blimpGroup = new THREE.Group();
  const blimpProps: THREE.Object3D[] = [];
  let blimpBannerMat: THREE.MeshStandardMaterial;
  {
    // Procedural LED Airship Banner Texture
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 128;
    const bctx = bCanvas.getContext('2d');
    if (bctx) {
      const grad = bctx.createLinearGradient(0, 0, 512, 0);
      grad.addColorStop(0, '#071426');
      grad.addColorStop(0.5, '#0c2748');
      grad.addColorStop(1, '#071426');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 512, 128);
      bctx.strokeStyle = '#38bdf8';
      bctx.lineWidth = 4;
      bctx.strokeRect(6, 6, 500, 116);
      bctx.fillStyle = '#f8fafc';
      bctx.font = 'bold 42px sans-serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillText('★ SKYLINE ZERO ★', 256, 50);
      bctx.fillStyle = '#38bdf8';
      bctx.font = 'bold 22px sans-serif';
      bctx.fillText('AURELIA COAST AIRSHIP', 256, 94);
    }
    const bannerTex = trackTex(new THREE.CanvasTexture(bCanvas));
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    bannerTex.anisotropy = Math.min(8, maxAnisotropy);

    const envelopeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.34, metalness: 0.45}),
    );
    const finNavyMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f294a, roughness: 0.36, metalness: 0.38}),
    );
    const gondolaMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.25, metalness: 0.72}),
    );
    blimpBannerMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: bannerTex,
        emissiveMap: bannerTex,
        emissive: 0xffffff,
        emissiveIntensity: 1.2,
        roughness: 0.25,
      }),
    );

    // Sculpted elliptical airship hull via LatheGeometry
    const blimpPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const z = (t - 0.5) * 62;
      const r = Math.sin(t * Math.PI) * 11.5 * (1 - 0.14 * t);
      blimpPts.push(new THREE.Vector2(Math.max(0.05, r), z));
    }
    const hullGeo = trackGeo(new THREE.LatheGeometry(blimpPts, 20));
    hullGeo.rotateX(Math.PI / 2);
    const hullMesh = new THREE.Mesh(hullGeo, envelopeMat);
    hullMesh.castShadow = true;
    blimpGroup.add(hullMesh);

    // Glowing LED billboard panels on both port & starboard flanks
    const panelGeo = trackGeo(new THREE.PlaneGeometry(28, 7.2));
    const panelL = new THREE.Mesh(panelGeo, blimpBannerMat);
    panelL.position.set(-11.4, 0, 2);
    panelL.rotation.y = -Math.PI / 2;
    const panelR = new THREE.Mesh(panelGeo, blimpBannerMat);
    panelR.position.set(11.4, 0, 2);
    panelR.rotation.y = Math.PI / 2;
    blimpGroup.add(panelL, panelR);

    // Cruciform tail fins
    const vFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 17, 10)), finNavyMat);
    vFin.position.set(0, 0, -23);
    const hFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17, 0.6, 10)), finNavyMat);
    hFin.position.set(0, 0, -23);
    blimpGroup.add(vFin, hFin);

    // Underslung passenger gondola + twin ducted propellers
    const gondola = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 3.6, 14)), gondolaMat);
    gondola.position.set(0, -12.4, 4);
    blimpGroup.add(gondola);
    for (const side of [-1, 1]) {
      const prop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.25, 0.25)), envelopeMat);
      prop.position.set(side * 3.1, -12.2, 1.5);
      blimpGroup.add(prop);
      blimpProps.push(prop);
    }

    group.add(blimpGroup);
  }

  // =========================================================================
  // 4. SIERRA RIDGE DEEP-SPACE RADIO TELESCOPE ARRAY (3 Swiveling Dishes)
  // =========================================================================
  const radioDishes: THREE.Object3D[] = [];
  {
    const dishWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.36, metalness: 0.35, side: THREE.DoubleSide}),
    );
    const dishBaseMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x64748b, roughness: 0.62, metalness: 0.45}),
    );

    const dishProfile = [
      new THREE.Vector2(0.1, 0),
      new THREE.Vector2(2.6, 0.35),
      new THREE.Vector2(5.4, 1.45),
      new THREE.Vector2(7.6, 3.2),
    ];
    const dishGeo = trackGeo(new THREE.LatheGeometry(dishProfile, 20));
    dishGeo.rotateX(Math.PI / 2);

    const dishCoords: [number, number][] = [
      [-776, -32],
      [-748, -12],
      [-796, -64],
    ];
    for (const [dx, dz] of dishCoords) {
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 2.8, 7.5, 10)), dishBaseMat);
      ped.position.set(dx, 77.5 + 3.75, dz);
      const swivel = new THREE.Group();
      swivel.position.set(dx, 77.5 + 8.2, dz);
      const dish = new THREE.Mesh(dishGeo, dishWhiteMat);
      dish.rotation.x = -0.58;
      const feed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 5.2, 6)), dishBaseMat);
      feed.position.set(0, 2.2, 2.6);
      feed.rotation.x = 0.85;
      swivel.add(dish, feed);
      group.add(ped, swivel);
      radioDishes.push(swivel);
    }
  }

  // =========================================================================
  // 5. NORTH POINT LIGHTHOUSE KEEPER'S COTTAGE & GALLERY RAILING ([340, 0, -670])
  // =========================================================================
  const cottageSmokePuffs: THREE.Mesh[] = [];
  {
    const cottage = new THREE.Group();
    cottage.position.set(352, 8.5, -666);
    cottage.rotation.y = -0.45;
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.78, metalness: 0.05}),
    );
    const roofRedMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xb91c1c, roughness: 0.68, metalness: 0.1}),
    );
    const warmWinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      }),
    );
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.5, 4.6, 6.8)), wallMat);
    body.position.y = 2.3;
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.2, 3.2, 4)), roofRedMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.2;
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.7, 1.4, 3.6)), warmWinMat);
    win.position.y = 2.6;
    const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 3.4, 1.1)), roofRedMat);
    chimney.position.set(2.4, 6.8, -1.2);
    cottage.add(body, roof, win, chimney);
    group.add(cottage);

    // Lighthouse gallery catwalk railing around lantern room (y = 43.8)
    const rail = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.55, 0.18, 6, 20)),
      trackMat(new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.4, metalness: 0.7})),
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.set(340, 44.2, -670);
    group.add(rail);

    const smokeMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xe2e8f0, transparent: true, opacity: 0.28, depthWrite: false}),
    );
    const puffGeo = trackGeo(new THREE.DodecahedronGeometry(0.95, 0));
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(puffGeo, smokeMat);
      group.add(p);
      cottageSmokePuffs.push(p);
    }
  }

  // =========================================================================
  // EASTER EGG #1: ERIC LINDBERRY'S HORSE + 5 CASES OF DOG FOOD AT FRANKLIN'S HOUSE
  //                + ERIC'S HELLCAT-SWAPPED DODGE DAKOTA "SLEEPER" ([-48, 4.05, 575])
  // =========================================================================
  let horseTail: THREE.Mesh | null = null;
  let horseHeadGroup: THREE.Group | null = null;
  let dogTail: THREE.Mesh | null = null;
  const sleeperExhaustPuffs: THREE.Mesh[] = [];
  let sleeperBlowerMesh: THREE.Object3D | null = null;
  {
    const home = new THREE.Group();
    home.position.set(-48, 4.05, 575);

    // Procedural "KIBBLE - 5 CASES" dog food carton texture & "ERIC'S SLEEPER" garage neon sign
    const kibbleCanvas = document.createElement('canvas');
    kibbleCanvas.width = 128;
    kibbleCanvas.height = 128;
    const kctx = kibbleCanvas.getContext('2d');
    if (kctx) {
      kctx.fillStyle = '#c28b4e';
      kctx.fillRect(0, 0, 128, 128);
      kctx.fillStyle = '#dc2626';
      kctx.fillRect(8, 22, 112, 34);
      kctx.fillStyle = '#ffffff';
      kctx.font = 'bold 20px sans-serif';
      kctx.textAlign = 'center';
      kctx.fillText('DOG FOOD', 64, 46);
      kctx.fillStyle = '#1e293b';
      kctx.font = 'bold 14px sans-serif';
      kctx.fillText('DELIVERY', 64, 86);
    }
    const kibbleTex = trackTex(new THREE.CanvasTexture(kibbleCanvas));
    kibbleTex.colorSpace = THREE.SRGBColorSpace;

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 64;
    const sctx = signCanvas.getContext('2d');
    if (sctx) {
      sctx.fillStyle = '#0f172a';
      sctx.fillRect(0, 0, 256, 64);
      sctx.strokeStyle = '#f97316';
      sctx.lineWidth = 4;
      sctx.strokeRect(3, 3, 250, 58);
      sctx.fillStyle = '#fbbf24';
      sctx.font = 'bold 20px sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText("FRANKLIN'S · HELLCAT GARAGE", 128, 39);
    }
    const signTex = trackTex(new THREE.CanvasTexture(signCanvas));
    signTex.colorSpace = THREE.SRGBColorSpace;

    const lawnMat = trackMat(new THREE.MeshStandardMaterial({color: 0x3b9b50, roughness: 0.92}));
    const driveMat = trackMat(new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.85}));
    const houseWallMat = trackMat(new THREE.MeshStandardMaterial({color: 0xf4e8d1, roughness: 0.78}));
    const roofMat = trackMat(new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.74}));
    const horseBrownMat = trackMat(new THREE.MeshStandardMaterial({color: 0x7c3f1d, roughness: 0.72}));
    const maneDarkMat = trackMat(new THREE.MeshStandardMaterial({color: 0x26150b, roughness: 0.85}));
    const saddleMat = trackMat(new THREE.MeshStandardMaterial({color: 0x991b1b, roughness: 0.6}));
    const kibbleMat = trackMat(new THREE.MeshStandardMaterial({map: kibbleTex, roughness: 0.82}));
    const dakotaGreenMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x2f4f38, roughness: 0.42, metalness: 0.35}),
    );
    const chromeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.1, metalness: 0.96}),
    );
    const blowerRedMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.25, metalness: 0.45}),
    );
    const tireMat = trackMat(new THREE.MeshStandardMaterial({color: 0x111827, roughness: 0.88}));
    const winDarkMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.15, metalness: 0.85}),
    );

    // Franklin's Lawn, Driveway, Cozy 3D Ranch Home & Open Speed-Shop Garage
    const yard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 0.26, 28)), lawnMat);
    yard.position.y = 0.13;
    const drive = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.3, 18)), driveMat);
    drive.position.set(8.5, 0.16, -4);
    const house = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 5.4, 11)), houseWallMat);
    house.position.set(-4.5, 2.8, 4.5);
    const houseRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(10.5, 3.6, 4)), roofMat);
    houseRoof.rotation.y = Math.PI / 4;
    houseRoof.position.set(-4.5, 7.2, 4.5);
    const garage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 4.8, 10)), houseWallMat);
    garage.position.set(8.5, 2.5, 5.5);
    const garageDoorOpen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 3.6, 0.4)), winDarkMat);
    garageDoorOpen.position.set(8.5, 1.9, 0.4);
    const garageSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.8, 1.6, 0.25)),
      trackMat(new THREE.MeshStandardMaterial({map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.9})),
    );
    garageSign.position.set(8.5, 4.8, 0.35);
    home.add(yard, drive, house, houseRoof, garage, garageDoorOpen, garageSign);

    // ERIC LINDBERRY'S CHESTNUT HORSE hitched outside Franklin's porch!
    const horse = new THREE.Group();
    horse.position.set(-5.8, 0.26, -4.8);
    horse.rotation.y = 0.55;
    const hBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.75, 1.75, 6, 8)), horseBrownMat);
    hBody.rotation.x = Math.PI / 2;
    hBody.position.set(0, 1.95, 0);
    const hSaddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.35, 1.05)), saddleMat);
    hSaddle.position.set(0, 2.58, 0.05);
    for (const [lx, lz] of [
      [-0.42, -0.82],
      [0.42, -0.82],
      [-0.42, 0.82],
      [0.42, 0.82],
    ]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.13, 1.75, 6)), horseBrownMat);
      leg.position.set(lx, 0.88, lz);
      horse.add(leg);
    }
    horseHeadGroup = new THREE.Group();
    horseHeadGroup.position.set(0, 2.35, -1.1);
    const hNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 1.35, 7)), horseBrownMat);
    hNeck.position.set(0, 0.52, -0.22);
    hNeck.rotation.x = -0.45;
    const hHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.48, 1.05)), horseBrownMat);
    hHead.position.set(0, 1.15, -0.68);
    hHead.rotation.x = 0.42;
    const hMane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.25, 0.32)), maneDarkMat);
    hMane.position.set(0, 0.65, 0.05);
    hMane.rotation.x = -0.45;
    horseHeadGroup.add(hNeck, hHead, hMane);

    horseTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.22, 1.25, 6)), maneDarkMat);
    horseTail.position.set(0, 1.65, 1.38);
    horseTail.rotation.x = 0.32;
    horse.add(hBody, hSaddle, horseHeadGroup, horseTail);
    home.add(horse);

    // 5 STACKED CASES OF DOG FOOD delivered right beside Franklin's front walk!
    const caseGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.82, 0.9));
    const casePositions: [number, number, number, number][] = [
      [-1.4, 0.68, -3.2, 0.05],
      [-0.1, 0.68, -3.1, -0.08],
      [1.15, 0.68, -3.3, 0.12],
      [-0.75, 1.5, -3.15, -0.04],
      [0.52, 1.5, -3.2, 0.09],
    ];
    for (const [bx, by, bz, rot] of casePositions) {
      const box = new THREE.Mesh(caseGeo, kibbleMat);
      box.position.set(bx, by, bz);
      box.rotation.y = rot;
      home.add(box);
    }

    // Franklin's Excited Golden Dog sitting beside the 5 dog-food cases wagging its tail!
    const dogGoldMat = trackMat(new THREE.MeshStandardMaterial({color: 0xd97706, roughness: 0.78}));
    const dog = new THREE.Group();
    dog.position.set(2.3, 0.26, -3.8);
    dog.rotation.y = -0.6;
    const dBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.56, 0.95)), dogGoldMat);
    dBody.position.y = 0.52;
    const dHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.44, 0.55)), dogGoldMat);
    dHead.position.set(0, 0.92, -0.42);
    dogTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 5)), dogGoldMat);
    dogTail.position.set(0, 0.75, 0.56);
    dogTail.rotation.x = 0.65;
    dog.add(dBody, dHead, dogTail);
    home.add(dog);

    // ERIC'S OLD DODGE DAKOTA PICKUP WITH MASSIVE HELLCAT SUPERCHARGER BLOWER ("THE SLEEPER")!
    const dakota = new THREE.Group();
    dakota.position.set(8.5, 0.3, -5.6);
    dakota.rotation.y = 0.14;
    const truckBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 1.1, 6.4)), dakotaGreenMat);
    truckBed.position.set(0, 1.15, 0);
    const truckCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 1.15, 2.35)), dakotaGreenMat);
    truckCab.position.set(0, 2.15, 0.25);
    const truckGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.78, 2.0)), winDarkMat);
    truckGlass.position.set(0, 2.2, 0.22);
    // Oversized chrome Hellcat supercharger blower + red triple-butterfly scoop poking out of the hood!
    const blowerGroup = new THREE.Group();
    blowerGroup.position.set(0, 2.02, -1.95);
    const blowerBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.78, 1.35)), chromeMat);
    const scoop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.48, 1.55)), chromeMat);
    scoop.position.y = 0.58;
    const butterflies = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.34, 0.16)), blowerRedMat);
    butterflies.position.set(0, 0.58, -0.78);
    blowerGroup.add(blowerBlock, scoop, butterflies);
    sleeperBlowerMesh = blowerGroup;

    // Wide rear drag slicks + front wheels
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.56, 12));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz, sc] of [
      [-1.4, -2.0, 0.92],
      [1.4, -2.0, 0.92],
      [-1.48, 1.9, 1.18],
      [1.48, 1.9, 1.18],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.58 * sc, wz);
      w.scale.set(sc, sc, sc);
      dakota.add(w);
    }
    dakota.add(truckBed, truckCab, truckGlass, blowerGroup);
    home.add(dakota);

    // Pulsing Hellcat V8 exhaust puffs from dual rear tailpipes
    const exMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xdbeafe, transparent: true, opacity: 0.3, depthWrite: false}),
    );
    const exGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 0));
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(exGeo, exMat);
      dakota.add(p);
      sleeperExhaustPuffs.push(p);
    }

    group.add(home);
  }

  // =========================================================================
  // EASTER EGG #2: RANDOM ROAMING CLASSIFIED UFO / FLYING SAUCER
  // =========================================================================
  const ufoGroup = new THREE.Group();
  const ufoRimLights: THREE.Mesh[] = [];
  let ufoBeamMesh: THREE.Mesh;
  let ufoBeamMat: THREE.MeshBasicMaterial;
  const ufoWaypoints = [
    new THREE.Vector3(-1910, 155, -260), // Hovering over Mojave Proving Grounds
    new THREE.Vector3(-1180, 165, 920), // Inspecting Red-Rock Hydro Dam
    new THREE.Vector3(-880, 195, -1240), // Buzzing Snow-Peak Radar Station
    new THREE.Vector3(-715, 165, -95), // Scanning Sierra Ridge Observatory
    new THREE.Vector3(980, 145, -1060), // Cruising above Natural Sea Arch
  ];
  let ufoCurrentPos = ufoWaypoints[0].clone();
  let ufoTargetIdx = 0;
  let ufoHoverTimer = 14;
  {
    const saucerMetalMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xcbd5e1, roughness: 0.16, metalness: 0.92}),
    );
    const ufoDomeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.6,
        roughness: 0.12,
        metalness: 0.4,
      }),
    );
    const rimLightMat = trackMat(new THREE.MeshBasicMaterial({color: 0x6ee7b7}));

    const saucerPts = [
      new THREE.Vector2(0.1, -2.4),
      new THREE.Vector2(6.5, -1.9),
      new THREE.Vector2(13.5, -0.3),
      new THREE.Vector2(14.0, 0.25),
      new THREE.Vector2(7.5, 2.2),
      new THREE.Vector2(0.1, 2.6),
    ];
    const saucerMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(saucerPts, 24)), saucerMetalMat);
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(5.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      ufoDomeMat,
    );
    dome.position.y = 1.6;
    ufoGroup.add(saucerMesh, dome);

    const orbGeo = trackGeo(new THREE.SphereGeometry(0.68, 6, 6));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const orb = new THREE.Mesh(orbGeo, rimLightMat);
      orb.position.set(Math.cos(a) * 12.6, 0.15, Math.sin(a) * 12.6);
      ufoGroup.add(orb);
      ufoRimLights.push(orb);
    }

    // Translucent shimmering emerald tractor beam cone
    ufoBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ufoBeamMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 22, 115, 16, 1, true)), ufoBeamMat);
    ufoBeamMesh.position.y = -59;
    ufoGroup.add(ufoBeamMesh);
    ufoGroup.position.copy(ufoCurrentPos);
    group.add(ufoGroup);
  }

  // =========================================================================
  // EASTER EGG #3: CASTAWAY "SOS" TREASURE ISLAND ([1420, 0, 940])
  // =========================================================================
  let campfireFlame: THREE.Mesh | null = null;
  const signalSmokePuffs: THREE.Mesh[] = [];
  {
    const ix = 1420;
    const iz = 940;
    const isle = new THREE.Group();
    isle.position.set(ix, 0, iz);

    const sandMat = trackMat(new THREE.MeshStandardMaterial({color: 0xf4d898, roughness: 0.92}));
    const shoalMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0x22d3ee, transparent: true, opacity: 0.34, depthWrite: false}),
    );
    const driftWoodMat = trackMat(new THREE.MeshStandardMaterial({color: 0x855e42, roughness: 0.9}));
    const leafMat = trackMat(new THREE.MeshStandardMaterial({color: 0x2e8b47, roughness: 0.78}));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.92,
      }),
    );

    const shoal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(42, 48, 0.35, 18)), shoalMat);
    shoal.position.y = 0.18;
    const sand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 34, 4.2, 16)), sandMat);
    sand.position.y = 1.6;
    isle.add(shoal, sand);

    // Curved leaning lone coconut palm
    const palmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4, 3.4, -3),
      new THREE.Vector3(-7, 9.5, -5),
      new THREE.Vector3(-11, 15.2, -7),
    ]);
    const palmTrunk = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(palmCurve, 10, 0.55, 6, false)), driftWoodMat);
    isle.add(palmTrunk);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.18, 1.25)), leafMat);
      frond.position.set(-11 + Math.cos(a) * 2.5, 15.0, -7 + Math.sin(a) * 2.5);
      frond.rotation.y = -a;
      frond.rotation.z = -0.35;
      isle.add(frond);
    }

    // Giant 3D Driftwood "S O S" spelled across the golden beach!
    const logGeo = trackGeo(new THREE.BoxGeometry(1, 0.55, 1));
    const addLog = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(logGeo, driftWoodMat);
      m.scale.set(w, 1, d);
      m.position.set(x, 3.85, z);
      isle.add(m);
    };
    // 'S' (left)
    addLog(-11, 4, 5.2, 1.0);
    addLog(-13.1, 6.2, 1.0, 4.2);
    addLog(-11, 8.2, 5.2, 1.0);
    addLog(-8.9, 10.4, 1.0, 4.2);
    addLog(-11, 12.4, 5.2, 1.0);
    // 'O' (center)
    addLog(0, 4, 5.2, 1.0);
    addLog(0, 12.4, 5.2, 1.0);
    addLog(-2.1, 8.2, 1.0, 8.8);
    addLog(2.1, 8.2, 1.0, 8.8);
    // 'S' (right)
    addLog(11, 4, 5.2, 1.0);
    addLog(8.9, 6.2, 1.0, 4.2);
    addLog(11, 8.2, 5.2, 1.0);
    addLog(13.1, 10.4, 1.0, 4.2);
    addLog(11, 12.4, 5.2, 1.0);

    // Open Treasure Chest overflowing with gleaming gold + crackling Campfire
    const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.8, 2.2)), driftWoodMat);
    chest.position.set(7.5, 4.4, -6.5);
    const goldPile = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.15, 0)), goldMat);
    goldPile.position.set(7.5, 5.4, -6.5);
    goldPile.scale.set(1.2, 0.65, 0.85);
    campfireFlame = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.3, 3.2, 7)),
      trackMat(new THREE.MeshBasicMaterial({color: 0xff7b00})),
    );
    campfireFlame.position.set(-1.5, 5.1, -6.8);
    isle.add(chest, goldPile, campfireFlame);

    const smokeMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xf1f5f9, transparent: true, opacity: 0.34, depthWrite: false}),
    );
    const puffGeo = trackGeo(new THREE.DodecahedronGeometry(1.9, 1));
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(puffGeo, smokeMat);
      isle.add(p);
      signalSmokePuffs.push(p);
    }

    group.add(isle);
  }

  // =========================================================================
  // EASTER EGG #4: WAVING BIGFOOT / SASQUATCH ON SIERRA RIDGE OVERLOOK ([-635, 77.5, -142])
  // =========================================================================
  let bigfootWaveArm: THREE.Group | null = null;
  {
    const bf = new THREE.Group();
    bf.position.set(-635, 77.5, -142);
    bf.rotation.y = 0.85;
    const furMat = trackMat(new THREE.MeshStandardMaterial({color: 0x452815, roughness: 0.95}));
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(1.15, 1.8, 6, 8)), furMat);
    torso.position.y = 3.5;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.88, 8, 8)), furMat);
    head.position.set(0, 5.25, 0.12);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 2.2, 7)), furMat);
      leg.position.set(side * 0.62, 1.1, 0);
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.36, 1.65)), furMat);
      foot.position.set(side * 0.62, 0.18, 0.35);
      bf.add(leg, foot);
    }
    const leftArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.32, 2.3, 6)), furMat);
    leftArm.position.set(-1.5, 3.2, 0);
    leftArm.rotation.z = 0.2;

    bigfootWaveArm = new THREE.Group();
    bigfootWaveArm.position.set(1.35, 4.2, 0);
    const rightArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.32, 2.5, 6)), furMat);
    rightArm.position.set(0.3, 1.1, 0);
    rightArm.rotation.z = -0.35;
    bigfootWaveArm.add(rightArm);

    bf.add(torso, head, leftArm, bigfootWaveArm);
    group.add(bf);
  }

  // =========================================================================
  // EASTER EGG #5: "AURELIA NESSIE" SEA MONSTER IN NORTH BAY ([440, 0, -860])
  // =========================================================================
  const nessieGroup = new THREE.Group();
  let nessieRipple: THREE.Mesh | null = null;
  {
    const nessieMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x15803d, roughness: 0.38, metalness: 0.22}),
    );
    const bellyMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x86efac, roughness: 0.45, metalness: 0.12}),
    );
    // 3 arched emerald humps + graceful S-curved neck + curious head
    for (let h = 0; h < 3; h++) {
      const hump = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.2 - h * 0.45, 12, 10)), nessieMat);
      hump.scale.set(0.85, 0.85, 1.55);
      hump.position.set(0, 1.2 - h * 0.25, h * 11.5);
      nessieGroup.add(hump);
    }
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.8, -5),
      new THREE.Vector3(0, 6.2, -9.5),
      new THREE.Vector3(0, 12.2, -12.5),
      new THREE.Vector3(0, 13.8, -16.2),
    ]);
    const neck = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(neckCurve, 14, 1.45, 8, false)), nessieMat);
    const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.1, 10, 8)), nessieMat);
    snout.scale.set(0.85, 0.72, 1.6);
    snout.position.set(0, 13.9, -17.6);
    const crest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 2.2, 2.6)), bellyMat);
    crest.position.set(0, 15.2, -15.6);

    nessieRipple = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(12, 22, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    nessieRipple.rotation.x = -Math.PI / 2;
    nessieRipple.position.set(0, 0.38, 4);
    nessieGroup.add(neck, snout, crest, nessieRipple);
    nessieGroup.position.set(440, -16, -860);
    group.add(nessieGroup);
  }

  // =========================================================================
  // EASTER EGG #6: GIANT HARBOR ART RUBBER DUCKIE ([278, 0.2, -110]) & ALPINE MONOLITH
  // =========================================================================
  const duckGroup = new THREE.Group();
  let monolithMesh: THREE.Mesh | null = null;
  {
    const duckYellowMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xfacc15, roughness: 0.24, metalness: 0.08}),
    );
    const duckOrangeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.32, metalness: 0.08}),
    );
    const duckEyeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.1, metalness: 0.5}),
    );

    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.8, 18, 14)), duckYellowMat);
    body.scale.set(1.02, 0.78, 1.28);
    body.position.set(0, 4.2, 0);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.8, 5.2, 8)), duckYellowMat);
    tail.rotation.x = 0.85;
    tail.position.set(0, 7.0, 8.2);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.4, 16, 12)), duckYellowMat);
    head.position.set(0, 10.6, -5.2);
    const bill = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.3, 12, 8)), duckOrangeMat);
    bill.scale.set(1.15, 0.48, 1.45);
    bill.position.set(0, 9.8, -9.6);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 8, 8)), duckEyeMat);
      eye.position.set(side * 2.1, 11.6, -8.5);
      const wing = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.8, 10, 8)), duckYellowMat);
      wing.scale.set(0.35, 0.72, 1.32);
      wing.position.set(side * 6.8, 5.0, 0.5);
      duckGroup.add(eye, wing);
    }
    duckGroup.add(body, tail, head, bill);
    duckGroup.position.set(278, 0.2, -110);
    duckGroup.rotation.y = -0.65;
    group.add(duckGroup);

    // Mysterious gleaming chrome/gold Sci-Fi Monolith on Northern Snow-Peak ([-842, 134, -1212])
    const monoMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.42,
        roughness: 0.08,
        metalness: 0.96,
      }),
    );
    monolithMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 14, 5.6)), monoMat);
    monolithMesh.position.set(-842, 141, -1212);
    group.add(monolithMesh);
  }

  // =========================================================================
  // QUALITY SCALING & ZERO-GC ANIMATION LOOP
  // =========================================================================
  let quality: GraphicsQuality = 'high';
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    blimpGroup.visible = q !== 'low';
  };

  const update = (dt: number, elapsed: number, _aircraftPos: THREE.Vector3, tod: TimeOfDay) => {
    // 1. Sea Arch crashing surf foam pulse
    for (let i = 0; i < archSurfRings.length; i++) {
      const s = 1 + Math.sin(elapsed * 1.45 + i * 1.8) * 0.08;
      archSurfRings[i].scale.setScalar(s);
    }

    // 2. Slewing Construction Tower Cranes + sliding trolleys
    for (let i = 0; i < towerCranes.length; i++) {
      const tc = towerCranes[i];
      tc.jib.rotation.y = Math.sin(elapsed * 0.14 + tc.phase) * 0.95;
      tc.trolley.position.x = 24 + Math.sin(elapsed * 0.35 + tc.phase) * 14;
    }

    // 3. Coastal Airship / Blimp grand loop over Downtown & Stadium
    if (blimpGroup.visible) {
      const bAng = elapsed * 0.022;
      const bx = -160 + Math.cos(bAng) * 430;
      const bz = -160 + Math.sin(bAng) * 370;
      const vx = -Math.sin(bAng) * 430 * 0.022;
      const vz = Math.cos(bAng) * 370 * 0.022;
      blimpGroup.position.set(bx, 198 + Math.sin(elapsed * 0.45) * 4.5, bz);
      blimpGroup.rotation.set(0, Math.atan2(vx, vz), Math.sin(elapsed * 0.35) * 0.03);
      blimpBannerMat.emissiveIntensity = tod === 'night' ? 1.85 : tod === 'sunset' ? 1.35 : 0.75;
      for (let i = 0; i < blimpProps.length; i++) {
        blimpProps[i].rotation.z += dt * 18;
      }
    }

    // 4. Deep-Space Radio Telescope Array unison sky-scan
    const scanYaw = Math.sin(elapsed * 0.18) * 0.85;
    for (let i = 0; i < radioDishes.length; i++) {
      radioDishes[i].rotation.y = scanYaw + i * 0.25;
    }

    // 5. Lighthouse Keeper's Cottage cozy chimney smoke
    for (let i = 0; i < cottageSmokePuffs.length; i++) {
      const t = (elapsed * 0.28 + i / cottageSmokePuffs.length) % 1;
      cottageSmokePuffs[i].position.set(
        353.8 + t * 5.2,
        16.8 + t * 10.5,
        -668.2 + Math.sin(elapsed + i) * 0.9,
      );
      cottageSmokePuffs[i].scale.setScalar(0.55 + t * 1.65);
    }

    // 6. Easter Egg #1: Eric's Horse, Franklin's Wagging Dog & Hellcat Sleeper V8 rumble
    if (horseTail) horseTail.rotation.z = Math.sin(elapsed * 2.8) * 0.32;
    if (horseHeadGroup) horseHeadGroup.rotation.x = Math.sin(elapsed * 1.3) * 0.16;
    if (dogTail) dogTail.rotation.z = Math.sin(elapsed * 11.5) * 0.55;
    if (sleeperBlowerMesh) {
      // Subtle idle supercharger cam lope vibration
      sleeperBlowerMesh.rotation.z = Math.sin(elapsed * 26) * 0.035;
    }
    for (let i = 0; i < sleeperExhaustPuffs.length; i++) {
      const t = (elapsed * 0.75 + i / sleeperExhaustPuffs.length) % 1;
      const side = i % 2 === 0 ? -0.65 : 0.65;
      sleeperExhaustPuffs[i].position.set(side, 0.75 + t * 1.4, 3.4 + t * 3.8);
      sleeperExhaustPuffs[i].scale.setScalar(0.35 + t * 1.25);
    }

    // 7. Easter Egg #2: Random Roaming UFO / Flying Saucer with pulsing lights & tractor beam
    ufoHoverTimer -= dt;
    if (ufoHoverTimer <= 0) {
      ufoTargetIdx = (ufoTargetIdx + 1 + Math.floor(Math.random() * 2)) % ufoWaypoints.length;
      ufoHoverTimer = 18 + Math.random() * 10;
    }
    const ufoTarget = ufoWaypoints[ufoTargetIdx];
    const lerpK = 1 - Math.exp(-0.55 * dt);
    ufoCurrentPos.lerp(ufoTarget, lerpK);
    ufoGroup.position.set(
      ufoCurrentPos.x + Math.sin(elapsed * 0.7) * 18,
      ufoCurrentPos.y + Math.sin(elapsed * 1.9) * 4.2,
      ufoCurrentPos.z + Math.cos(elapsed * 0.65) * 18,
    );
    ufoGroup.rotation.y += dt * 1.45;
    ufoGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.09;
    const beamOn = Math.sin(elapsed * 0.55) > 0.25 && quality !== 'low';
    ufoBeamMesh.visible = beamOn;
    if (beamOn) {
      ufoBeamMat.opacity = 0.14 + Math.sin(elapsed * 6.5) * 0.06;
    }
    for (let i = 0; i < ufoRimLights.length; i++) {
      ufoRimLights[i].visible = Math.floor(elapsed * 8 + i) % 3 !== 0;
    }

    // 8. Easter Egg #3: Castaway "SOS" Island Campfire & Rising Signal Smoke
    if (campfireFlame) {
      const fp = 0.85 + Math.sin(elapsed * 13) * 0.22;
      campfireFlame.scale.set(fp, 0.9 + fp * 0.3, fp);
    }
    for (let i = 0; i < signalSmokePuffs.length; i++) {
      const t = (elapsed * 0.18 + i / signalSmokePuffs.length) % 1;
      signalSmokePuffs[i].position.set(
        -1.5 + t * 14 + Math.sin(elapsed + i) * 1.4,
        6.8 + t * 44,
        -6.8 + t * 8,
      );
      signalSmokePuffs[i].scale.setScalar(0.6 + t * 2.8);
    }

    // 9. Easter Egg #4: Waving Bigfoot on Sierra Ridge Overlook
    if (bigfootWaveArm) {
      bigfootWaveArm.rotation.z = -0.25 + Math.sin(elapsed * 5.2) * 0.48;
    }

    // 10. Easter Egg #5: "Aurelia Nessie" Sea Monster surfacing & diving cycle (36s loop)
    const nessieCycle = elapsed % 36;
    let nessieY = -18;
    if (nessieCycle < 22) {
      const u = nessieCycle / 22;
      const env = Math.sin(u * Math.PI);
      nessieY = -12 + env * 13.5 + Math.sin(elapsed * 2.2) * 0.65;
    }
    nessieGroup.position.y = nessieY;
    nessieGroup.rotation.y = elapsed * 0.18;
    if (nessieRipple) {
      nessieRipple.visible = nessieY > -4;
      nessieRipple.scale.setScalar(0.85 + Math.sin(elapsed * 2.8) * 0.16);
    }

    // 11. Easter Egg #6: Giant Harbor Rubber Duckie bobbing & Golden Alpine Monolith hovering
    duckGroup.position.y = 0.25 + Math.sin(elapsed * 1.55) * 0.42;
    duckGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.06;
    duckGroup.rotation.x = Math.cos(elapsed * 0.9) * 0.04;
    if (monolithMesh) {
      monolithMesh.rotation.y = elapsed * 0.35;
      monolithMesh.position.y = 141 + Math.sin(elapsed * 1.4) * 1.2;
    }
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  const getUfoPosition = (out: THREE.Vector3): THREE.Vector3 => {
    return out.copy(ufoGroup.position);
  };

  return {
    update,
    getUfoPosition,
    setQuality,
    dispose,
  };
}
