import * as THREE from 'three';
import type {GraphicsQuality, TimeOfDay} from '../types';
import type {StaticBoxCollider} from './CoastalCityWorld';

export interface LandmarkBeautificationHandle {
  update: (dt: number, elapsed: number, tod: TimeOfDay) => void;
  setQuality: (q: GraphicsQuality) => void;
  dispose: () => void;
}

interface SailboatAgent {
  group: THREE.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  angle: number;
  speed: number;
  heelBase: number;
  phase: number;
}

interface AirlinerAgent {
  group: THREE.Group;
  strobeL: THREE.Mesh;
  strobeR: THREE.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  alt: number;
  angle: number;
  speed: number;
}

interface ChopperAgent {
  group: THREE.Group;
  mainRotor: THREE.Object3D;
  tailRotor: THREE.Object3D;
  searchlight: THREE.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  alt: number;
  angle: number;
  speed: number;
}

/**
 * High-Detail Architectural Landmarks, Living Maritime/Air Traffic & Coastal Beautification:
 *  - Aurelia Grand Coastal Stadium (sculpted tiered oval bowl, painted grass pitch, tension roof arches, 4 LED floodlight towers)
 *  - MS Aurelia Star Luxury Cruise Liner (8 tiered balcony decks, glass atrium, twin funnels, top-deck pool & waterslide, foaming wake)
 *  - White-Sail Regatta Fleet (14 sculpted heeling sailboats with mainsails, jibs & colorful spinnakers gliding across Azure Bay)
 *  - Live Ambient Air Traffic (2 cruising twin-jet airliners with contrails & blinking strobes + 2 spinning-rotor helicopters)
 *  - Aurelia Solar Power Concentrator Tower & 96-Mirror Heliostat Array (glinting sunlight receiver west of airport)
 *  - Central Park Grand Tiered Marble Fountain Plaza (animated rising water jets, mist rings, wrought-iron lamps & blooming cherry trees)
 *  - 5 Sculpted Coastal Lifeguard Watchtowers along Aurelia Beach & warm boardwalk pier lights
 */
export function createLandmarkBeautification(
  parentGroup: THREE.Group,
  colliders: StaticBoxCollider[],
  maxAnisotropy = 4,
): LandmarkBeautificationHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_landmark_beautification';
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

  let seed = 91733;
  const rng = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const dummy = new THREE.Object3D();

  // =========================================================================
  // 1. AURELIA GRAND COASTAL STADIUM ([-455, 4.0, -370])
  // =========================================================================
  const nightGlowMats: THREE.MeshStandardMaterial[] = [];
  let stadiumFloodMat: THREE.MeshStandardMaterial;
  const stadiumSkyBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe8f6ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const stadiumUpHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const stadiumSkyBeams: THREE.Mesh[] = [];
  const chopperBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  {
    const sx = -455;
    const sz = -370;
    const stadium = new THREE.Group();
    stadium.position.set(sx, 4.0, sz);

    // Procedural high-detail mowed stadium turf + crisp white field lines texture
    const pitchCanvas = document.createElement('canvas');
    pitchCanvas.width = 512;
    pitchCanvas.height = 512;
    const pctx = pitchCanvas.getContext('2d');
    if (pctx) {
      // Alternating mowed emerald grass stripes
      for (let i = 0; i < 16; i++) {
        pctx.fillStyle = i % 2 === 0 ? '#2f8a47' : '#379c52';
        pctx.fillRect(0, i * 32, 512, 32);
      }
      // Subtle grass grain
      pctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let i = 0; i < 600; i++) {
        pctx.fillRect(rng() * 512, rng() * 512, 3, 2);
      }
      // Crisp white pitch boundary, midfield line, center circle & penalty boxes
      pctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
      pctx.lineWidth = 4;
      pctx.strokeRect(42, 30, 428, 452);
      pctx.beginPath();
      pctx.moveTo(42, 256);
      pctx.lineTo(470, 256);
      pctx.stroke();
      pctx.beginPath();
      pctx.arc(256, 256, 48, 0, Math.PI * 2);
      pctx.stroke();
      // Top & bottom penalty areas + yard ticks
      pctx.strokeRect(148, 30, 216, 74);
      pctx.strokeRect(198, 30, 116, 30);
      pctx.strokeRect(148, 408, 216, 74);
      pctx.strokeRect(198, 452, 116, 30);
      // Center emblem dot
      pctx.fillStyle = '#f8fafc';
      pctx.beginPath();
      pctx.arc(256, 256, 6, 0, Math.PI * 2);
      pctx.fill();
    }
    const pitchTex = trackTex(new THREE.CanvasTexture(pitchCanvas));
    pitchTex.colorSpace = THREE.SRGBColorSpace;
    pitchTex.anisotropy = Math.min(8, maxAnisotropy);

    const concreteLightMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.72, metalness: 0.12}),
    );
    const concreteWarmMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xcbd5e1, roughness: 0.78, metalness: 0.08}),
    );
    const steelRoofMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.34, metalness: 0.65}),
    );
    const steelDarkMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.45, metalness: 0.72}),
    );
    const seatBlueMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1d4ed8, roughness: 0.68, metalness: 0.12}),
    );
    const seatGoldMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xd97706, roughness: 0.62, metalness: 0.18}),
    );
    const ribbonGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.35,
        roughness: 0.2,
        metalness: 0.2,
      }),
    );
    nightGlowMats.push(ribbonGlowMat);

    stadiumFloodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff7ed,
        emissiveIntensity: 2.2,
        roughness: 0.12,
        metalness: 0.1,
      }),
    );

    // Paved surrounding plaza apron
    const plaza = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(102, 106, 0.8, 36)), concreteWarmMat);
    plaza.scale.set(0.84, 1, 1.06);
    plaza.position.y = 0.4;
    plaza.receiveShadow = true;
    stadium.add(plaza);

    // Sculpted Lathe outer architectural stadium facade (flared ribbed concrete/steel bowl)
    const outerProfile = [
      new THREE.Vector2(72, 0),
      new THREE.Vector2(76, 6),
      new THREE.Vector2(82, 18),
      new THREE.Vector2(84, 28),
      new THREE.Vector2(76, 30),
      new THREE.Vector2(66, 23),
      new THREE.Vector2(56, 12),
      new THREE.Vector2(49, 2),
      new THREE.Vector2(49, 0),
    ];
    const bowlGeo = trackGeo(new THREE.LatheGeometry(outerProfile, 36));
    const bowlMesh = new THREE.Mesh(bowlGeo, concreteLightMat);
    bowlMesh.scale.set(0.82, 1, 1.06);
    bowlMesh.castShadow = true;
    bowlMesh.receiveShadow = true;
    stadium.add(bowlMesh);

    // Tiered inner seating bowls (lower royal blue + upper golden club deck)
    const lowerTierGeo = trackGeo(new THREE.CylinderGeometry(58, 49, 10, 32, 1, true));
    const lowerTier = new THREE.Mesh(lowerTierGeo, seatBlueMat);
    lowerTier.scale.set(0.82, 1, 1.06);
    lowerTier.position.y = 7.2;
    const upperTierGeo = trackGeo(new THREE.CylinderGeometry(71, 61, 11, 32, 1, true));
    const upperTier = new THREE.Mesh(upperTierGeo, seatGoldMat);
    upperTier.scale.set(0.82, 1, 1.06);
    upperTier.position.y = 18.8;
    // Render both sides of tiered rings cleanly
    seatBlueMat.side = THREE.DoubleSide;
    seatGoldMat.side = THREE.DoubleSide;
    stadium.add(lowerTier, upperTier);

    // Glowing wrap-around LED Fascia Ribbon between decks
    const ribbonGeo = trackGeo(new THREE.CylinderGeometry(60.5, 60.5, 1.8, 36, 1, true));
    ribbonGlowMat.side = THREE.DoubleSide;
    const ribbon = new THREE.Mesh(ribbonGeo, ribbonGlowMat);
    ribbon.scale.set(0.82, 1, 1.06);
    ribbon.position.y = 13.2;
    stadium.add(ribbon);

    // Sweeping cantilevered aerodynamic aluminum roof ring (open sky center)
    const roofRingGeo = trackGeo(new THREE.TorusGeometry(69, 8.5, 10, 36));
    roofRingGeo.rotateX(Math.PI / 2);
    const roofRing = new THREE.Mesh(roofRingGeo, steelRoofMat);
    roofRing.scale.set(0.84, 0.34, 1.08);
    roofRing.position.y = 31.2;
    roofRing.castShadow = true;
    stadium.add(roofRing);

    // Twin iconic parabolic structural steel roof arches spanning north-south
    for (const side of [-1, 1]) {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 42, 27, -86),
        new THREE.Vector3(side * 48, 46, -42),
        new THREE.Vector3(side * 50, 52, 0),
        new THREE.Vector3(side * 48, 46, 42),
        new THREE.Vector3(side * 42, 27, 86),
      ]);
      const archGeo = trackGeo(new THREE.TubeGeometry(archCurve, 28, 1.8, 8, false));
      const arch = new THREE.Mesh(archGeo, steelRoofMat);
      arch.castShadow = true;
      stadium.add(arch);
    }

    // Exterior architectural vertical facade ribs (24 sculpted fins via InstancedMesh)
    const ribGeo = trackGeo(new THREE.BoxGeometry(1.6, 28, 5.2));
    const ribInst = new THREE.InstancedMesh(ribGeo, steelDarkMat, 24);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rx = Math.cos(a) * 80 * 0.82;
      const rz = Math.sin(a) * 80 * 1.06;
      dummy.position.set(rx, 14.5, rz);
      dummy.rotation.set(0, -a + Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ribInst.setMatrixAt(i, dummy.matrix);
    }
    ribInst.instanceMatrix.needsUpdate = true;
    ribInst.computeBoundingSphere();
    stadium.add(ribInst);

    // Lush emerald painted football/soccer pitch at stadium floor
    const pitchMat = trackMat(
      new THREE.MeshStandardMaterial({map: pitchTex, roughness: 0.88, metalness: 0.02}),
    );
    const pitch = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(76, 108)), pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 1.25;
    pitch.receiveShadow = true;
    stadium.add(pitch);

    // 4 Towering Angled Stadium Floodlight Pylons with properly focused downward pitch beams & widening night sky-glow
    const floodCorners: [number, number][] = [
      [-52, -72],
      [52, -72],
      [-52, 72],
      [52, 72],
    ];
    // CylinderGeometry(radiusTop, radiusBottom, height): y=0 is narrow focal lamp (r=3.0), y=+92 is wide beam pool on pitch (r=28)
    const stadiumPitchBeamGeo = trackGeo(new THREE.CylinderGeometry(28, 3.0, 92, 18, 1, true));
    stadiumPitchBeamGeo.translate(0, 46, 0);
    // Subtle upward atmospheric night halo flaring OUTWARD into the sky (narrow 2.8 at lamp -> wide 16 aloft, never inverted!)
    const stadiumUpHaloGeo = trackGeo(new THREE.CylinderGeometry(16, 2.8, 74, 14, 1, true));
    stadiumUpHaloGeo.translate(0, 37, 0);

    const upAxis = new THREE.Vector3(0, 1, 0);
    const zAxis = new THREE.Vector3(0, 0, 1);
    const bankPos = new THREE.Vector3();
    const pitchAim = new THREE.Vector3();
    const beamDir = new THREE.Vector3();
    const haloDir = new THREE.Vector3();

    for (const [fx, fz] of floodCorners) {
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 2.0, 52, 8)), steelDarkMat);
      mast.position.set(fx, 26, fz);

      bankPos.set(fx * 0.96, 51, fz * 0.96);
      // Aim each tower diagonally across its half of the lush grass pitch so all 4 beams illuminate the field evenly
      pitchAim.set(fx * 0.14, 1.5, fz * 0.18);
      beamDir.subVectors(pitchAim, bankPos).normalize();

      const bank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 5.2, 1.8)), stadiumFloodMat);
      bank.position.copy(bankPos);
      bank.quaternion.setFromUnitVectors(zAxis, beamDir);

      // Properly focused downward volumetric floodlight beam (narrow at LED bank -> wide across grass turf)
      const pitchBeam = new THREE.Mesh(stadiumPitchBeamGeo, stadiumSkyBeamMat);
      pitchBeam.position.copy(bankPos);
      pitchBeam.quaternion.setFromUnitVectors(upAxis, beamDir);
      pitchBeam.visible = false;
      stadiumSkyBeams.push(pitchBeam);

      // Soft widening upward night-game atmospheric glow rising above each light pylon
      haloDir.set(-fx * 0.0022, 1.0, -fz * 0.0018).normalize();
      const upHalo = new THREE.Mesh(stadiumUpHaloGeo, stadiumUpHaloMat);
      upHalo.position.set(fx * 0.96, 52.5, fz * 0.96);
      upHalo.quaternion.setFromUnitVectors(upAxis, haloDir);
      upHalo.visible = false;
      stadiumSkyBeams.push(upHalo);

      stadium.add(mast, bank, pitchBeam, upHalo);
    }

    // Soft additive pitch illumination pool on the grass under the floodlights at night
    const pitchPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(46, 28)), stadiumUpHaloMat);
    pitchPool.rotation.x = -Math.PI / 2;
    pitchPool.scale.set(0.84, 1.18, 1);
    pitchPool.position.set(0, 1.48, 0);
    pitchPool.visible = false;
    stadiumSkyBeams.push(pitchPool);
    stadium.add(pitchPool);

    group.add(stadium);
    colliders.push({cx: sx, cy: 20, cz: sz, hx: 68, hy: 18, hz: 88});
  }

  // =========================================================================
  // 2. "MS AURELIA STAR" LUXURY OCEAN CRUISE LINER (Cruising Outer Azure Bay)
  // =========================================================================
  const cruiseGroup = new THREE.Group();
  const cruiseWakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const cruisePuffs: THREE.Mesh[] = [];
  {
    const whiteHullMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.28, metalness: 0.24}),
    );
    const navyStripeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f294a, roughness: 0.34, metalness: 0.38}),
    );
    const redBootMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x991b1b, roughness: 0.58, metalness: 0.2}),
    );
    const glassAtriumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0xfde68a,
        emissiveIntensity: 0.55,
        roughness: 0.14,
        metalness: 0.85,
      }),
    );
    nightGlowMats.push(glassAtriumMat);
    const teakDeckMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xb68652, roughness: 0.72, metalness: 0.05}),
    );
    const poolWaterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.3,
      }),
    );
    const funnelBlueMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.32, metalness: 0.42}),
    );
    const goldTrimMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.32, metalness: 0.72}),
    );

    // Waterline + sculpted white hull + raked bow
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 3.6, 152)), redBootMat);
    boot.position.set(0, 1.3, 0);
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27, 8.2, 148)), whiteHullMat);
    hull.position.set(0, 6.8, -2);
    hull.castShadow = true;
    const navyBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27.4, 2.2, 146)), navyStripeMat);
    navyBand.position.set(0, 8.6, -2);
    const bow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(16, 32, 4)), whiteHullMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(0.84, 1.0, 0.55);
    bow.position.set(0, 6.8, -90);

    // 5 Stepped Luxury Balcony Superstructure Decks with warm glowing cabin glass bands
    const deckSpecs: [number, number, number, number][] = [
      [25.5, 134, 12.6, 2],
      [24.4, 124, 16.4, 4],
      [23.2, 114, 20.2, 5],
      [21.6, 102, 24.0, 7],
      [19.4, 86, 27.6, 10],
    ];
    for (const [dw, dl, dy, dz] of deckSpecs) {
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dw, 3.3, dl)), whiteHullMat);
      deck.position.set(0, dy, dz);
      deck.castShadow = true;
      const winBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dw + 0.35, 1.65, dl - 4)), glassAtriumMat);
      winBand.position.set(0, dy + 0.15, dz);
      cruiseGroup.add(deck, winBand);
    }

    // Forward panoramic curved command bridge wings
    const bridgeWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(33, 3.0, 7.5)), whiteHullMat);
    bridgeWing.position.set(0, 26.2, -46);
    const bridgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31, 1.5, 8.0)), glassAtriumMat);
    bridgeWin.position.set(0, 26.4, -46.2);

    // Sun-kissed Lido Teak Pool Deck + Turquoise Pool + Curved Gold Waterslide
    const lidoDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.6, 0.5, 80)), teakDeckMat);
    lidoDeck.position.set(0, 29.4, 10);
    const pool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.4, 24)), poolWaterMat);
    pool.position.set(0, 29.65, -2);
    const slideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.2, 36.5, 22),
      new THREE.Vector3(9.0, 34.2, 16),
      new THREE.Vector3(6.8, 31.6, 10),
      new THREE.Vector3(3.8, 29.9, 6),
    ]);
    const slide = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(slideCurve, 18, 0.9, 8, false)), goldTrimMat);

    // Twin iconic winged cruise funnels + golden trim + rising wispy steam
    for (const fz of [16, 32]) {
      const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 4.2, 9.5, 10)), funnelBlueMat);
      fBase.scale.set(0.85, 1, 1.45);
      fBase.position.set(0, 33.8, fz);
      const fFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 1.4, 4.2)), goldTrimMat);
      fFin.position.set(0, 37.8, fz + 0.8);
      cruiseGroup.add(fBase, fFin);
    }

    // Wide foaming aft wake
    const wake = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(42, 128)), cruiseWakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.42, 134);

    const steamMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xf1f5f9, transparent: true, opacity: 0.25, depthWrite: false}),
    );
    const steamGeo = trackGeo(new THREE.DodecahedronGeometry(2.0, 1));
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(steamGeo, steamMat);
      cruiseGroup.add(puff);
      cruisePuffs.push(puff);
    }

    cruiseGroup.add(boot, hull, navyBand, bow, bridgeWing, bridgeWin, lidoDeck, pool, slide, wake);
    group.add(cruiseGroup);
  }

  // =========================================================================
  // 3. WHITE-SAIL REGATTA FLEET (14 Sculpted Heeling Sailboats in Azure Bay)
  // =========================================================================
  const sailboats: SailboatAgent[] = [];
  {
    const sbHullMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.26, metalness: 0.2}),
    );
    const sbDeckMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xc2935e, roughness: 0.68, metalness: 0.05}),
    );
    const mastMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.35, metalness: 0.78}),
    );
    const mainSailMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.62,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    );

    // Sculpted extruded triangular mainsail & jib sail geometries
    const mainSailShape = new THREE.Shape();
    mainSailShape.moveTo(0, 0);
    mainSailShape.lineTo(0, 11.2);
    mainSailShape.quadraticCurveTo(2.9, 6.2, 4.6, 0.4);
    mainSailShape.closePath();
    const mainSailGeo = trackGeo(new THREE.ShapeGeometry(mainSailShape, 8));

    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(0, 9.6);
    jibShape.quadraticCurveTo(-2.1, 4.5, -3.4, 0.2);
    jibShape.closePath();
    const jibGeo = trackGeo(new THREE.ShapeGeometry(jibShape, 8));

    const sbHullGeo = trackGeo(new THREE.ConeGeometry(2.0, 11.5, 6));
    sbHullGeo.rotateX(Math.PI / 2);
    sbHullGeo.scale(1.0, 0.46, 1.0);
    const sbCabinGeo = trackGeo(new THREE.BoxGeometry(2.1, 1.1, 4.2));
    const sbMastGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 13.4, 6));
    const sbBoomGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 6));
    sbBoomGeo.rotateX(Math.PI / 2);

    const spinnakerColors = [0x0ea5e9, 0xf43f5e, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xec4899, 0x06b6d4];
    const spinnakerMats = spinnakerColors.map((hex) =>
      trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.56,
          metalness: 0.04,
          side: THREE.DoubleSide,
        }),
      ),
    );

    const regattaZones: [number, number, number, number][] = [
      [410, -85, 88, 64],
      [455, 85, 95, 72],
      [355, -210, 68, 52],
      [515, -225, 72, 56],
      [880, 120, 120, 90],
      [530, 260, 86, 68],
      [920, -210, 110, 82],
    ];

    for (let i = 0; i < 14; i++) {
      const zSpec = regattaZones[i % regattaZones.length];
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(sbHullGeo, sbHullMat);
      hull.position.y = 0.65;
      const cabin = new THREE.Mesh(sbCabinGeo, sbDeckMat);
      cabin.position.set(0, 1.25, 0.4);
      const mast = new THREE.Mesh(sbMastGeo, mastMat);
      mast.position.set(0, 7.6, -0.4);
      const boom = new THREE.Mesh(sbBoomGeo, mastMat);
      boom.position.set(0, 2.6, 2.2);

      // Mainsail oriented along +Z (stern) with gentle billow angle
      const mainSail = new THREE.Mesh(mainSailGeo, mainSailMat);
      mainSail.rotation.y = -Math.PI / 2 + 0.16;
      mainSail.position.set(0.05, 2.6, -0.35);

      // Colorful billowing spinnaker / jib forward
      const jib = new THREE.Mesh(jibGeo, spinnakerMats[i % spinnakerMats.length]);
      jib.rotation.y = -Math.PI / 2 + 0.22;
      jib.position.set(0.08, 2.4, -0.5);

      boat.add(hull, cabin, mast, boom, mainSail, jib);
      const scale = 0.88 + rng() * 0.42;
      boat.scale.setScalar(scale);
      group.add(boat);

      sailboats.push({
        group: boat,
        cx: zSpec[0] + (rng() - 0.5) * 35,
        cz: zSpec[1] + (rng() - 0.5) * 35,
        rx: zSpec[2] * (0.8 + rng() * 0.35),
        rz: zSpec[3] * (0.8 + rng() * 0.35),
        angle: (i / 14) * Math.PI * 2,
        speed: (0.045 + rng() * 0.032) * (i % 2 === 0 ? 1 : -1),
        heelBase: 0.12 + rng() * 0.08,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  // =========================================================================
  // 4. LIVE AMBIENT AIR TRAFFIC (2 Cruising Twin-Jet Airliners + 2 Helicopters)
  // =========================================================================
  const airliners: AirlinerAgent[] = [];
  const choppers: ChopperAgent[] = [];
  {
    const jetWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.26, metalness: 0.42}),
    );
    const jetLiveryBlueMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.32, metalness: 0.52}),
    );
    const jetLiveryCoralMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xe11d48, roughness: 0.32, metalness: 0.48}),
    );
    const jetDarkMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.35, metalness: 0.72}),
    );
    const contrailMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    const strobeRedMat = trackMat(new THREE.MeshBasicMaterial({color: 0xff2244}));
    const strobeGreenMat = trackMat(new THREE.MeshBasicMaterial({color: 0x22ff66}));

    const airlinerConfigs: [number, number, number, number, number, number, THREE.Material][] = [
      [180, -120, 1280, 960, 245, 0.052, jetLiveryBlueMat],
      [-260, 180, 1480, 1140, 285, -0.044, jetLiveryCoralMat],
    ];

    for (const [cx, cz, rx, rz, alt, spd, liveryMat] of airlinerConfigs) {
      const plane = new THREE.Group();
      // Fuselage + tapered nose + tailcone (forward is +Z so lookAt aligns naturally)
      const fuse = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 26, 12)), jetWhiteMat);
      fuse.rotation.x = Math.PI / 2;
      const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 6.2, 12)), jetWhiteMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 16.1;
      const tailCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 8.0, 12)), jetWhiteMat);
      tailCone.rotation.x = -Math.PI / 2;
      tailCone.position.z = -17.0;
      const cockpitWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.9, 2.2)), jetDarkMat);
      cockpitWin.position.set(0, 1.1, 13.6);

      // Swept main wings + winglets
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.5, 0.48, 4.4)), jetWhiteMat);
        wing.position.set(side * 8.2, -0.3, 1.0);
        wing.rotation.y = side * -0.34;
        const winglet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 2.4, 1.6)), liveryMat);
        winglet.position.set(side * 15.6, 0.85, -1.6);
        winglet.rotation.z = side * -0.22;

        // Under-wing twin turbofan nacelles
        const nac = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 0.92, 4.4, 10)), jetDarkMat);
        nac.rotation.x = Math.PI / 2;
        nac.position.set(side * 5.8, -1.5, 2.4);

        // Long translucent condensation contrail ribbons trailing each engine
        const trail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 2.6, 95, 6, 1, true)), contrailMat);
        trail.rotation.x = Math.PI / 2;
        trail.position.set(side * 5.8, -1.5, -50);

        plane.add(wing, winglet, nac, trail);
      }

      // Vertical tail fin + horizontal stabilizers
      const vFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 7.6, 5.4)), liveryMat);
      vFin.position.set(0, 4.2, -14.2);
      vFin.rotation.x = -0.36;
      const hStab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.2, 0.32, 2.8)), jetWhiteMat);
      hStab.position.set(0, 0.6, -15.5);

      const strobeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 6, 6)), strobeRedMat);
      strobeL.position.set(-15.7, 1.8, -1.6);
      const strobeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.6, 6, 6)), strobeGreenMat);
      strobeR.position.set(15.7, 1.8, -1.6);

      plane.add(fuse, nose, tailCone, cockpitWin, vFin, hStab, strobeL, strobeR);
      group.add(plane);

      airliners.push({
        group: plane,
        strobeL,
        strobeR,
        cx,
        cz,
        rx,
        rz,
        alt,
        angle: rng() * Math.PI * 2,
        speed: spd,
      });
    }

    // 2 Coastal News / Executive Tour Helicopters circling downtown & Emerald Key
    const chopperConfigs: [number, number, number, number, number, number, number][] = [
      [40, -60, 260, 290, 128, 0.14, 0xdc2626], // Coastal Air-News Red Chopper
      [660, -40, 210, 250, 108, -0.16, 0x0ea5e9], // Emerald Key VIP Charter Chopper
    ];
    for (const [cx, cz, rx, rz, alt, spd, bodyHex] of chopperConfigs) {
      const heli = new THREE.Group();
      const bodyMat = trackMat(
        new THREE.MeshStandardMaterial({color: bodyHex, roughness: 0.34, metalness: 0.45}),
      );
      const cab = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.1, 10, 8)), bodyMat);
      cab.scale.set(0.95, 0.9, 1.7);
      const noseGlass = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.8, 10, 8)), jetDarkMat);
      noseGlass.scale.set(0.9, 0.72, 1.15);
      noseGlass.position.set(0, 0.25, 1.65);
      const boom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.52, 7.6, 8)), bodyMat);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(0, 0.3, -5.2);
      const tailFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.2, 1.3)), bodyMat);
      tailFin.position.set(0, 0.9, -8.8);
      for (const side of [-1, 1]) {
        const skid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 5.4, 6)), jetDarkMat);
        skid.rotation.x = Math.PI / 2;
        skid.position.set(side * 1.45, -1.9, 0.3);
        heli.add(skid);
      }

      const mainRotor = new THREE.Group();
      mainRotor.position.set(0, 2.35, 0);
      const blade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.08, 0.48)), jetDarkMat);
      const blade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.08, 11.4)), jetDarkMat);
      mainRotor.add(blade1, blade2);

      const tailRotor = new THREE.Group();
      tailRotor.position.set(0.35, 1.1, -8.9);
      const tBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.2, 0.24)), jetWhiteMat);
      tailRotor.add(tBlade);

      // Sweeping volumetric night/sunset helicopter searchlight cone
      const beamGeo = trackGeo(new THREE.ConeGeometry(16, 118, 12, 1, true));
      beamGeo.translate(0, -59, 0);
      const searchlight = new THREE.Mesh(beamGeo, chopperBeamMat);
      searchlight.position.set(0, -1.6, 1.8);
      searchlight.rotation.x = -0.32;
      searchlight.visible = false;

      heli.add(cab, noseGlass, boom, tailFin, mainRotor, tailRotor, searchlight);
      group.add(heli);

      choppers.push({
        group: heli,
        mainRotor,
        tailRotor,
        searchlight,
        cx,
        cz,
        rx,
        rz,
        alt,
        angle: rng() * Math.PI * 2,
        speed: spd,
      });
    }
  }

  // =========================================================================
  // 5. AURELIA SOLAR CONCENTRATOR TOWER & 96-MIRROR HELIOSTAT FARM ([-530, 4.0, 175])
  // =========================================================================
  let solarReceiverMat: THREE.MeshStandardMaterial;
  {
    const sx = -530;
    const sz = 175;
    const solarGroup = new THREE.Group();
    solarGroup.position.set(sx, 4.0, sz);

    const towerConcreteMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xe5e7eb, roughness: 0.72, metalness: 0.12}),
    );
    solarReceiverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfde047,
        emissiveIntensity: 2.1,
        roughness: 0.15,
        metalness: 0.2,
      }),
    );
    const mirrorGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.08,
        metalness: 0.94,
      }),
    );
    const mirrorStandMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.52, metalness: 0.65}),
    );
    const padGravelMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xc8bca8, roughness: 0.92, metalness: 0.02}),
    );

    const farmPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 92, 0.5, 28)), padGravelMat);
    farmPad.position.y = 0.25;
    farmPad.receiveShadow = true;
    solarGroup.add(farmPad);

    // Sleek tapered central solar collector spire
    const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 7.6, 62, 14)), towerConcreteMat);
    spire.position.y = 31;
    spire.castShadow = true;
    const receiver = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 4.6, 10.5, 14)), solarReceiverMat);
    receiver.position.y = 66.5;
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.8, 5.5, 14)), mirrorStandMat);
    cap.position.y = 74.5;
    solarGroup.add(spire, receiver, cap);

    // 3 Concentric Rings of 96 Sun-Tracking Mirror Heliostats angled inward toward the glowing spire
    const mirrorGeo = trackGeo(new THREE.BoxGeometry(6.8, 0.25, 4.6));
    const standGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.45, 2.8, 6));
    const mirrorCount = 96;
    const mirrorInst = new THREE.InstancedMesh(mirrorGeo, mirrorGlassMat, mirrorCount);
    const standInst = new THREE.InstancedMesh(standGeo, mirrorStandMat, mirrorCount);

    let mIdx = 0;
    const rings: [number, number][] = [
      [28, 22],
      [48, 34],
      [68, 40],
    ];
    for (const [radius, count] of rings) {
      for (let i = 0; i < count && mIdx < mirrorCount; i++) {
        const a = (i / count) * Math.PI * 2;
        const mx = Math.cos(a) * radius;
        const mz = Math.sin(a) * radius;

        dummy.position.set(mx, 1.4, mz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        standInst.setMatrixAt(mIdx, dummy.matrix);

        dummy.position.set(mx, 3.0, mz);
        dummy.lookAt(0, 62, 0);
        dummy.rotateX(Math.PI * 0.34);
        dummy.updateMatrix();
        mirrorInst.setMatrixAt(mIdx, dummy.matrix);
        mIdx++;
      }
    }
    mirrorInst.count = mIdx;
    standInst.count = mIdx;
    mirrorInst.instanceMatrix.needsUpdate = true;
    standInst.instanceMatrix.needsUpdate = true;
    mirrorInst.computeBoundingSphere();
    standInst.computeBoundingSphere();
    solarGroup.add(mirrorInst, standInst);

    group.add(solarGroup);
    colliders.push({cx: sx, cy: 38, cz: sz, hx: 8, hy: 38, hz: 8});
  }

  // =========================================================================
  // 6. CENTRAL PARK GRAND TIERED MARBLE FOUNTAIN & BLOOMING CHERRY GROVE ([15, 4.1, 30])
  // =========================================================================
  const fountainJets: {mesh: THREE.Mesh; baseH: number; phase: number}[] = [];
  let fountainMistRing: THREE.Mesh | null = null;
  {
    const fx = 15;
    const fz = 30;
    const parkFeature = new THREE.Group();
    parkFeature.position.set(fx, 4.12, fz);

    const marbleMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf5f0e6, roughness: 0.42, metalness: 0.14}),
    );
    const bronzeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x926b38, roughness: 0.32, metalness: 0.82}),
    );
    const waterJetMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    const blossomMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf9a8d4, roughness: 0.82, metalness: 0.02}),
    );
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x5c4033, roughness: 0.9, metalness: 0.02}),
    );
    const lampPostMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.45, metalness: 0.75}),
    );
    const lampGlobeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfcd34d,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    nightGlowMats.push(lampGlobeMat);

    // Ornate 3-tier sculpted marble fountain basin right inside the reflecting pool
    const basinOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.8, 0.55, 8, 24)), marbleMat);
    basinOuter.rotation.x = Math.PI / 2;
    basinOuter.position.y = 0.65;
    const ped1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.7, 2.4, 12)), marbleMat);
    ped1.position.y = 1.4;
    const bowl1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 1.4, 0.85, 16)), marbleMat);
    bowl1.position.y = 2.7;
    const ped2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 2.0, 12)), marbleMat);
    ped2.position.y = 3.9;
    const bowl2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 0.8, 0.65, 16)), marbleMat);
    bowl2.position.y = 4.95;
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.52, 10, 8)), bronzeMat);
    finial.position.y = 5.65;
    parkFeature.add(basinOuter, ped1, bowl1, ped2, bowl2, finial);

    // Sculpted Modernist Golden-Bronze Gateway Arch flanking the north end of the plaza
    const artArch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(6.8, 0.52, 10, 24, Math.PI)),
      bronzeMat,
    );
    artArch.position.set(0, 0.4, -22);
    artArch.castShadow = true;
    parkFeature.add(artArch);

    // Animated glistening vertical & angled fountain water jets
    const centerJetGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.48, 1, 8, 1, true));
    const centerJet = new THREE.Mesh(centerJetGeo, waterJetMat);
    centerJet.position.set(0, 7.6, 0);
    parkFeature.add(centerJet);
    fountainJets.push({mesh: centerJet, baseH: 3.8, phase: 0});

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const jet = new THREE.Mesh(centerJetGeo, waterJetMat);
      jet.position.set(Math.cos(a) * 2.2, 4.1, Math.sin(a) * 2.2);
      jet.rotation.z = -Math.cos(a) * 0.28;
      jet.rotation.x = Math.sin(a) * 0.28;
      parkFeature.add(jet);
      fountainJets.push({mesh: jet, baseH: 2.3, phase: i * 0.95});
    }

    const mistRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    fountainMistRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.4, 4.4, 20)), mistRingMat);
    fountainMistRing.rotation.x = -Math.PI / 2;
    fountainMistRing.position.y = 0.52;
    parkFeature.add(fountainMistRing);

    // 8 Blooming Pink Jacaranda / Cherry Blossom Park Trees + 8 Classic Wrought-Iron Plaza Lamps
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 3.8, 7));
    const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(2.35, 1));
    const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 4.6, 6));
    const lampBulbGeo = trackGeo(new THREE.SphereGeometry(0.38, 8, 6));

    const parkZSpots = [-68, -44, -18, 18, 44, 68, -88, 88];
    for (let i = 0; i < parkZSpots.length; i++) {
      const pz = parkZSpots[i];
      const side = i % 2 === 0 ? -9.5 : 9.5;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(side, 1.9, pz);
      const canopy = new THREE.Mesh(canopyGeo, blossomMat);
      canopy.position.set(side, 4.8, pz);
      canopy.scale.set(1.12, 0.78, 1.08);
      canopy.castShadow = true;
      parkFeature.add(trunk, canopy);

      const lampSide = -side * 0.88;
      const pole = new THREE.Mesh(lampPoleGeo, lampPostMat);
      pole.position.set(lampSide, 2.3, pz);
      const bulb = new THREE.Mesh(lampBulbGeo, lampGlobeMat);
      bulb.position.set(lampSide, 4.8, pz);
      parkFeature.add(pole, bulb);
    }

    group.add(parkFeature);
  }

  // =========================================================================
  // 7. 5 SCULPTED COASTAL LIFEGUARD WATCHTOWERS ALONG AURELIA BEACH
  // =========================================================================
  {
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xc29b6e, roughness: 0.84, metalness: 0.04}),
    );
    const towerWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.45, metalness: 0.08}),
    );
    const towerTealMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.42, metalness: 0.16}),
    );
    const rescueRedMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.36, metalness: 0.12}),
    );
    const boothGlassMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.16, metalness: 0.82}),
    );

    const towerZPositions = [-340, -245, -75, 45, 145];
    for (const tz of towerZPositions) {
      const tw = new THREE.Group();
      tw.position.set(171, 1.75, tz);

      // 4 Stilts + elevated wooden deck + sloped access ramp
      for (const lx of [-1.6, 1.6]) {
        for (const lz of [-1.6, 1.6]) {
          const stilt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.8, 0.28)), woodMat);
          stilt.position.set(lx, 1.9, lz);
          tw.add(stilt);
        }
      }
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.32, 4.6)), woodMat);
      deck.position.y = 3.8;
      const ramp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.22, 5.2)), woodMat);
      ramp.position.set(-2.2, 1.9, 2.2);
      ramp.rotation.x = 0.68;

      // Painted lifeguard cabin + panoramic tinted windows + pitched roof + red rescue buoy
      const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.6, 3.2)), towerWhiteMat);
      cabin.position.y = 5.2;
      cabin.castShadow = true;
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 0.55, 3.3)), towerTealMat);
      stripe.position.y = 4.4;
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.32, 1.05, 2.6)), boothGlassMat);
      win.position.y = 5.55;
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.9, 1.35, 4)), towerTealMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 7.15;
      const buoy = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.14, 6, 12)), rescueRedMat);
      buoy.position.set(1.75, 4.8, 0);
      buoy.rotation.y = Math.PI / 2;

      tw.add(deck, ramp, cabin, stripe, win, roof, buoy);
      group.add(tw);
    }
  }

  // =========================================================================
  // QUALITY SCALING & ZERO-GC PER-FRAME ANIMATION LOOP
  // =========================================================================
  let quality: GraphicsQuality = 'high';
  const setQuality = (q: GraphicsQuality) => {
    quality = q;
    const maxBoats = q === 'low' ? 6 : q === 'medium' ? 10 : sailboats.length;
    for (let i = 0; i < sailboats.length; i++) {
      sailboats[i].group.visible = i < maxBoats;
    }
    airliners[1].group.visible = q !== 'low';
    choppers[1].group.visible = q !== 'low';
  };

  const update = (dt: number, elapsed: number, tod: TimeOfDay) => {
    const isDark = tod === 'night' || tod === 'sunset';
    const targetGlow = tod === 'night' ? 1.85 : tod === 'sunset' ? 1.25 : 0.45;
    for (let i = 0; i < nightGlowMats.length; i++) {
      nightGlowMats[i].emissiveIntensity = targetGlow;
    }
    stadiumFloodMat.emissiveIntensity = tod === 'night' ? 3.0 : tod === 'sunset' ? 2.1 : 0.65;
    solarReceiverMat.emissiveIntensity = isDark ? 0.55 : 2.35;
    const showNightBeams = isDark && quality !== 'low';
    stadiumSkyBeamMat.opacity = tod === 'night' ? 0.14 : tod === 'sunset' ? 0.07 : 0;
    stadiumUpHaloMat.opacity = tod === 'night' ? 0.065 : tod === 'sunset' ? 0.032 : 0;
    for (let i = 0; i < stadiumSkyBeams.length; i++) {
      stadiumSkyBeams[i].visible = showNightBeams;
    }
    chopperBeamMat.opacity = tod === 'night' ? 0.19 : tod === 'sunset' ? 0.095 : 0;

    // 1. Cruise Liner gliding along scenic outer Azure Bay channel
    const cAng = elapsed * 0.011 + 0.6;
    const cRx = 260;
    const cRz = 210;
    const cX = 1120 + Math.cos(cAng) * cRx;
    const cZ = -610 + Math.sin(cAng) * cRz;
    const cVx = -Math.sin(cAng) * cRx * 0.011;
    const cVz = Math.cos(cAng) * cRz * 0.011;
    const cYaw = Math.atan2(-cVx, -cVz);
    cruiseGroup.position.set(cX, Math.sin(elapsed * 0.7) * 0.25, cZ);
    cruiseGroup.rotation.set(0, cYaw, Math.sin(elapsed * 0.55) * 0.014);
    cruiseWakeMat.opacity = 0.28 + Math.sin(elapsed * 2.1) * 0.07;

    for (let i = 0; i < cruisePuffs.length; i++) {
      const t = (elapsed * 0.32 + i / cruisePuffs.length) % 1;
      const fz = i % 2 === 0 ? 16 : 32;
      cruisePuffs[i].position.set(Math.sin(elapsed + i) * 1.1, 39.2 + t * 15, fz + t * 14);
      const s = 0.55 + t * 1.75;
      cruisePuffs[i].scale.setScalar(s);
    }

    // 2. White-Sail Regatta Fleet gracefully tacking & heeling in the ocean breeze
    for (let i = 0; i < sailboats.length; i++) {
      const sb = sailboats[i];
      if (!sb.group.visible) continue;
      sb.angle += sb.speed * dt;
      const sx = sb.cx + Math.cos(sb.angle) * sb.rx;
      const sz = sb.cz + Math.sin(sb.angle) * sb.rz;
      const vx = -Math.sin(sb.angle) * sb.rx * sb.speed;
      const vz = Math.cos(sb.angle) * sb.rz * sb.speed;
      const yaw = Math.atan2(vx, vz);
      const bob = Math.sin(elapsed * 1.9 + sb.phase) * 0.18;
      const heel = (sb.heelBase + Math.sin(elapsed * 1.1 + sb.phase) * 0.05) * (sb.speed > 0 ? 1 : -1);
      sb.group.position.set(sx, 0.1 + bob, sz);
      sb.group.rotation.set(Math.sin(elapsed * 1.4 + sb.phase) * 0.03, yaw, heel);
    }

    // 3. Cruising Commercial Airliners with blinking wingtip navigation strobes
    const strobeOn = Math.sin(elapsed * 7.5) > 0.62;
    for (let i = 0; i < airliners.length; i++) {
      const al = airliners[i];
      if (!al.group.visible) continue;
      al.angle += al.speed * dt;
      const ax = al.cx + Math.cos(al.angle) * al.rx;
      const az = al.cz + Math.sin(al.angle) * al.rz;
      const vx = -Math.sin(al.angle) * al.rx * al.speed;
      const vz = Math.cos(al.angle) * al.rz * al.speed;
      const yaw = Math.atan2(vx, vz);
      al.group.position.set(ax, al.alt + Math.sin(elapsed * 0.4 + i) * 4.5, az);
      al.group.rotation.set(0, yaw, al.speed > 0 ? -0.14 : 0.14);
      al.strobeL.visible = strobeOn;
      al.strobeR.visible = strobeOn;
    }

    // 4. Coastal Helicopters with fast-spinning main & tail rotors + sweeping night searchlight
    for (let i = 0; i < choppers.length; i++) {
      const ch = choppers[i];
      if (!ch.group.visible) continue;
      ch.angle += ch.speed * dt;
      const hx = ch.cx + Math.cos(ch.angle) * ch.rx;
      const hz = ch.cz + Math.sin(ch.angle) * ch.rz;
      const vx = -Math.sin(ch.angle) * ch.rx * ch.speed;
      const vz = Math.cos(ch.angle) * ch.rz * ch.speed;
      const yaw = Math.atan2(vx, vz);
      ch.group.position.set(hx, ch.alt + Math.sin(elapsed * 0.8 + i * 2) * 2.5, hz);
      ch.group.rotation.set(0.08, yaw, ch.speed > 0 ? -0.18 : 0.18);
      ch.mainRotor.rotation.y += dt * 24;
      ch.tailRotor.rotation.x += dt * 36;
      ch.searchlight.visible = showNightBeams;
      if (showNightBeams) {
        ch.searchlight.rotation.z = Math.sin(elapsed * 1.4 + i * 2.1) * 0.36;
        ch.searchlight.rotation.x = -0.28 + Math.cos(elapsed * 0.9 + i) * 0.18;
      }
    }

    // 5. Central Park Fountain animated shimmering water plumes
    if (quality !== 'low') {
      for (let i = 0; i < fountainJets.length; i++) {
        const fj = fountainJets[i];
        const h = fj.baseH * (0.86 + Math.sin(elapsed * 4.4 + fj.phase) * 0.16);
        fj.mesh.scale.set(1, h, 1);
      }
      if (fountainMistRing) {
        const pulse = 0.92 + Math.sin(elapsed * 3.1) * 0.12;
        fountainMistRing.scale.setScalar(pulse);
      }
    }
  };

  const dispose = () => {
    parentGroup.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    update,
    setQuality,
    dispose,
  };
}
