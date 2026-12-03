import * as THREE from 'three';
import {
  FINISH_OPTIONS,
  INTERIOR_OPTIONS,
  SKIN_OPTIONS,
  THRUSTER_FX_OPTIONS,
} from '../data/catalog';
import type {AircraftCustomization, AircraftFrameType} from '../types';
import {buildStreamlinedCockpit} from './CockpitInterior';

export interface AircraftRig {
  root: THREE.Group;
  nacelles: THREE.Group[];
  rotors: THREE.Object3D[];
  thrusterCones: THREE.Mesh[];
  navStrobe: THREE.Mesh;
  cockpitAnchor: THREE.Object3D;
  cockpitDashGlow: THREE.Mesh;
  applyCustomization: (c: AircraftCustomization) => void;
  setCockpitView?: (active: boolean) => void;
  updateVisuals: (params: {
    dt: number;
    elapsed: number;
    forwardSpeedRatio: number;
    verticalEffort: number;
    isBoosting: boolean;
    isLanded: boolean;
    turnInput?: number;
    pitchInput?: number;
  }) => void;
  dispose: () => void;
}

/**
 * Builds the classified SPECTRE-X9 Phantom military stealth VTOL gunship:
 *  - Sculpted faceted heavy gunship fuselage with tapered nose & tailboom, dorsal louvered intake scoop,
 *    and recessed shoulder turbine vents
 *  - Heavily framed multi-pane ballistic smoked canopy with glowing tactical HUD cockpit interior
 *  - High shoulder-mounted swept wings, under-wing tactical ordnance/sensor pods, & outboard wingtip winglets
 *  - Twin massive armored circular tilt-rotor ducted fans with glowing inner energy rings and
 *    high-density 10-blade pitched scimitar propellers (counter-rotating)
 *  - Tall swept V-tail stabilizers, underslung chin autocannon/FLIR turret, and grounded tricycle wheeled gear
 * Local orientation: -Z is forward nose, +Y is up, +X is starboard/right. Tires rest flush at y = 0.
 */
function buildStealthGunshipRig(
  customization: AircraftCustomization,
  isSoftwareGl: boolean,
): AircraftRig {
  const root = new THREE.Group();
  root.name = 'aircraft_stealth';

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

  // Core military PBR materials (crisp roughness contrast between matte RAM armor, gunmetal trim, metal, rubber, & glass)
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(customization.paintHex),
      metalness: 0.36,
      roughness: 0.56,
      clearcoat: 0.1,
      clearcoatRoughness: 0.45,
    }),
  );

  const darkArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#11161F'),
      metalness: 0.42,
      roughness: 0.62,
    }),
  );

  const gunmetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1E2633'),
      metalness: 0.72,
      roughness: 0.36,
    }),
  );

  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#94A3B8'),
      metalness: 0.9,
      roughness: 0.18,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0E1116'),
      metalness: 0.05,
      roughness: 0.9,
    }),
  );

  const stencilAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D97706'),
      metalness: 0.35,
      roughness: 0.45,
      emissive: new THREE.Color('#78350F'),
      emissiveIntensity: 0.25,
    }),
  );

  const ordnanceBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475569'),
      metalness: 0.55,
      roughness: 0.38,
    }),
  );

  const canopyExternalOpacity = isSoftwareGl ? 0.64 : 0.56;
  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#091628'),
      metalness: 0.24,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: canopyExternalOpacity,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0C1118'),
      roughness: 0.82,
      metalness: 0.08,
    }),
  );

  const dashGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38BDF8'),
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );

  const ductGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38BDF8'),
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 2.4,
      roughness: 0.18,
      metalness: 0.2,
    }),
  );

  const ductHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7DD3FC'),
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const thrusterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const thrusterCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E0F2FE'),
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const rotorBladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1B2432'),
      metalness: 0.78,
      roughness: 0.26,
    }),
  );

  const bladeTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#94A3B8'),
      metalness: 0.88,
      roughness: 0.2,
    }),
  );

  const rotorBlurMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Airframe lifted cleanly so all landing gear tires touch y = 0.000 flush
  const airframe = new THREE.Group();
  airframe.position.y = 1.28;
  root.add(airframe);

  // =========================================================================
  // 1. SCULPTED FACETED ARMORED GUNSHIP FUSELAGE (Side-Profile Extrude + Taper)
  // =========================================================================
  const hullProfile = new THREE.Shape();
  // CCW in (z, y): -Z is nose forward, +Z is tailboom aft
  hullProfile.moveTo(-3.72, -0.24);
  hullProfile.lineTo(-3.36, -0.52);
  hullProfile.lineTo(-2.22, -0.62);
  hullProfile.lineTo(0.98, -0.58);
  hullProfile.lineTo(2.08, -0.26);
  hullProfile.lineTo(3.72, -0.02);
  hullProfile.lineTo(3.78, 0.26);
  hullProfile.lineTo(1.88, 0.68);
  hullProfile.lineTo(0.55, 0.96);
  hullProfile.lineTo(-0.84, 0.96);
  // Step cleanly down into a real recessed cockpit bay so pilot camera & angular canopy sit flush
  hullProfile.lineTo(-0.98, 0.26);
  hullProfile.lineTo(-2.58, 0.24);
  hullProfile.lineTo(-3.46, -0.04);
  hullProfile.closePath();

  const hullDepth = 1.26;
  const hullGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullProfile, {
      depth: hullDepth,
      bevelEnabled: true,
      bevelThickness: 0.28,
      bevelSize: 0.16,
      bevelSegments: 2,
      steps: 1,
    }),
  );
  hullGeo.translate(0, 0, -hullDepth * 0.5);
  // Rotate so shapeX -> +Z, shapeY -> +Y, extrusion depth -> symmetric X
  hullGeo.rotateY(-Math.PI / 2);

  // Smoothly taper width toward nose tip and rear tailboom + subtle stealth diamond chine
  const hullPos = hullGeo.attributes.position;
  for (let i = 0; i < hullPos.count; i++) {
    const x = hullPos.getX(i);
    const y = hullPos.getY(i);
    const z = hullPos.getZ(i);

    let widthFactor = 1.0;
    if (z < -0.9) {
      const t = THREE.MathUtils.clamp((-0.9 - z) / 2.9, 0, 1);
      widthFactor = 1.0 - t * 0.52;
    } else if (z > 1.15) {
      const t = THREE.MathUtils.clamp((z - 1.15) / 2.75, 0, 1);
      widthFactor = 1.0 - t * 0.56;
    }
    // Slightly narrower crown and lower keel for crisp angular stealth facets
    const chineFactor = y > 0.65 ? 0.84 : y < -0.28 ? 0.88 : 1.0;
    hullPos.setX(i, x * widthFactor * chineFactor);
  }
  hullPos.needsUpdate = true;
  hullGeo.computeVertexNormals();

  const hullMesh = new THREE.Mesh(hullGeo, bodyMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  airframe.add(hullMesh);

  // Lower dark matte armored belly & nose chin contrast hull
  const lowerBellyGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.34, 4.18));
  const lbPos = lowerBellyGeo.attributes.position;
  for (let i = 0; i < lbPos.count; i++) {
    const x = lbPos.getX(i);
    const y = lbPos.getY(i);
    const z = lbPos.getZ(i);
    const noseT = z < -0.8 ? THREE.MathUtils.clamp((-0.8 - z) / 1.5, 0, 1) : 0;
    const aftT = z > 1.0 ? THREE.MathUtils.clamp((z - 1.0) / 1.2, 0, 1) : 0;
    const bottomT = y < 0 ? 0.84 : 1.0;
    lbPos.setX(i, x * (1 - noseT * 0.36 - aftT * 0.32) * bottomT);
  }
  lbPos.needsUpdate = true;
  lowerBellyGeo.computeVertexNormals();
  const lowerBelly = new THREE.Mesh(lowerBellyGeo, darkArmorMat);
  lowerBelly.position.set(0, -0.58, -1.05);
  lowerBelly.castShadow = true;
  airframe.add(lowerBelly);

  // Muscular side armor shoulder sponsons & recessed ribbed turbine air intake vents
  const sponsonGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.56, 2.55));
  const intakeRecessGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.32, 0.58));
  const sideLouverGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.032, 0.48));
  const cheekStencilGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.075, 0.38));

  for (const side of [-1, 1]) {
    const sponson = new THREE.Mesh(sponsonGeo, bodyMat);
    sponson.position.set(side * 0.94, 0.14, 0.36);
    sponson.rotation.z = side * -0.18;
    sponson.rotation.y = side * -0.06;
    sponson.castShadow = true;
    airframe.add(sponson);

    // Side dark lower cheek fairing along the nose
    const cheekArmor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.38, 2.05)),
      darkArmorMat,
    );
    cheekArmor.position.set(side * 0.68, -0.32, -2.18);
    cheekArmor.rotation.y = side * 0.17;
    cheekArmor.rotation.z = side * 0.22;
    airframe.add(cheekArmor);

    // Recessed forward shoulder intake vent with 4 dark horizontal louver slats
    const intake = new THREE.Mesh(intakeRecessGeo, darkArmorMat);
    intake.position.set(side * 1.02, 0.36, -0.62);
    intake.rotation.y = side * 0.18;
    airframe.add(intake);

    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(sideLouverGeo, gunmetalMat);
      slat.position.set(side * 1.04, 0.25 + s * 0.072, -0.63);
      slat.rotation.y = side * 0.18;
      airframe.add(slat);
    }

    // Subtle tactical amber warning chevron stencil on nose flank (reference detail)
    const stencil = new THREE.Mesh(cheekStencilGeo, stencilAmberMat);
    stencil.position.set(side * 0.72, -0.02, -2.08);
    stencil.rotation.y = side * 0.17;
    airframe.add(stencil);
  }

  // Raised dorsal turbine intake scoop directly behind the canopy with vertical louver grille
  const dorsalHoodGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.34, 1.56));
  const dorsalHood = new THREE.Mesh(dorsalHoodGeo, bodyMat);
  dorsalHood.position.set(0, 1.12, 0.28);
  dorsalHood.castShadow = true;
  airframe.add(dorsalHood);

  const dorsalRampGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.22, 0.92));
  const dorsalRamp = new THREE.Mesh(dorsalRampGeo, bodyMat);
  dorsalRamp.position.set(0, 1.02, 1.28);
  dorsalRamp.rotation.x = -0.28;
  airframe.add(dorsalRamp);

  const dorsalMouth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.22, 0.12)),
    darkArmorMat,
  );
  dorsalMouth.position.set(0, 1.14, -0.48);
  airframe.add(dorsalMouth);

  const dorsalSlatGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.2, 0.14));
  for (let i = -2; i <= 2; i++) {
    const dSlat = new THREE.Mesh(dorsalSlatGeo, gunmetalMat);
    dSlat.position.set(i * 0.14, 1.14, -0.5);
    airframe.add(dSlat);
  }

  // =========================================================================
  // 2. STREAMLINED TACTICAL COCKPIT INTERIOR & PANORAMIC OLED AVIONICS
  // =========================================================================
  const cockpit = buildStreamlinedCockpit({
    style: 'stealth',
    interiorMat,
    trimMat: gunmetalMat,
    accentMat: ductGlowMat,
    dashGlowMat,
    scale: 1.0,
  });
  cockpit.group.position.set(0, 0.34, -1.62);
  airframe.add(cockpit.group);
  const {cockpitAnchor, cockpitDashGlow} = cockpit;

  // Exact 3D vertices for the flat-faceted stealth ballistic glasshouse (ZERO rounded sphere bubble!)
  const vR_CTR = new THREE.Vector3(0, 1.12, -0.86);
  const vR_L = new THREE.Vector3(-0.56, 1.04, -0.92);
  const vR_R = new THREE.Vector3(0.56, 1.04, -0.92);

  const vM_CTR = new THREE.Vector3(0, 1.03, -1.52);
  const vM_L = new THREE.Vector3(-0.52, 0.96, -1.54);
  const vM_R = new THREE.Vector3(0.52, 0.96, -1.54);

  const vF_CTR = new THREE.Vector3(0, 0.39, -2.84);
  const vF_L = new THREE.Vector3(-0.46, 0.37, -2.56);
  const vF_R = new THREE.Vector3(0.46, 0.37, -2.56);

  const vS_MID_L = new THREE.Vector3(-0.74, 0.38, -1.56);
  const vS_MID_R = new THREE.Vector3(0.74, 0.38, -1.56);
  const vS_REAR_L = new THREE.Vector3(-0.8, 0.42, -0.94);
  const vS_REAR_R = new THREE.Vector3(0.8, 0.42, -0.94);

  // Helper to build exact flat-faceted planar quad/tri panels with guaranteed outward normals
  const buildFacetedMesh = (
    quads: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3?][],
    mat: THREE.Material,
    outwardRef: THREE.Vector3,
  ) => {
    const verts: number[] = [];
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const n = new THREE.Vector3();
    const center = new THREE.Vector3();
    const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
      e1.subVectors(b, a);
      e2.subVectors(c, a);
      n.crossVectors(e1, e2);
      center.copy(a).add(b).add(c).multiplyScalar(1 / 3).sub(outwardRef);
      if (n.dot(center) >= 0) {
        verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      } else {
        verts.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
      }
    };
    for (const [a, b, c, d] of quads) {
      pushTri(a, b, c);
      if (d) pushTri(a, c, d);
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  };

  const cockpitCenterRef = new THREE.Vector3(0, 0.52, -1.58);

  // Armored sloped stealth canopy roof deck & rear bulkhead plate (flush with dorsal turbine scoop)
  const canopyRoofMesh = buildFacetedMesh(
    [
      [vR_L, vR_CTR, vM_CTR, vM_L],
      [vR_CTR, vR_R, vM_R, vM_CTR],
      [vR_L, vS_REAR_L, vS_REAR_R, vR_R],
    ],
    bodyMat,
    cockpitCenterRef,
  );
  canopyRoofMesh.castShadow = true;
  airframe.add(canopyRoofMesh);

  // Flat-faceted smoked ballistic glass panes (twin raked V-windshields + angled side cheek/door windows)
  const canopyMesh = buildFacetedMesh(
    [
      [vM_CTR, vM_L, vF_L, vF_CTR], // Left flat raked front windshield
      [vM_CTR, vF_CTR, vF_R, vM_R], // Right flat raked front windshield
      [vM_L, vS_MID_L, vF_L], // Left front quarter cheek pane
      [vM_R, vF_R, vS_MID_R], // Right front quarter cheek pane
      [vR_L, vS_REAR_L, vS_MID_L, vM_L], // Left side pilot window
      [vR_R, vM_R, vS_MID_R, vS_REAR_R], // Right side pilot window
    ],
    canopyMat,
    cockpitCenterRef,
  );
  canopyMesh.renderOrder = 3;
  airframe.add(canopyMesh);

  // Exact vertex-to-vertex armored ballistic frame struts (zero gaps, crisp gunship look)
  const makeCanopyStrut = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    width: number,
    height = width,
  ): THREE.Mesh => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, height, len + 0.03)),
      darkArmorMat,
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.lookAt(p2);
    return mesh;
  };

  // Center armored V-windshield mullion (visible in external/garage view, cleanly hidden in cockpit camera)
  const centerMullion = makeCanopyStrut(vM_CTR, vF_CTR, 0.072, 0.072);
  airframe.add(centerMullion);

  // Perimeter & side armored canopy mullions (remain visible in cockpit view to frame peripheral vision!)
  const canopyStrutPairs: [THREE.Vector3, THREE.Vector3, number][] = [
    // Upper armored windshield brow bar
    [vM_L, vM_CTR, 0.076],
    [vM_CTR, vM_R, 0.076],
    // Rear roof edge beams
    [vR_L, vM_L, 0.072],
    [vR_R, vM_R, 0.072],
    // Swept outer A-pillars (frame the left & right windshield edges cleanly)
    [vM_L, vF_L, 0.075],
    [vM_R, vF_R, 0.075],
    // Side window B-pillars & rear door frames
    [vM_L, vS_MID_L, 0.068],
    [vM_R, vS_MID_R, 0.068],
    [vR_L, vS_REAR_L, 0.074],
    [vR_R, vS_REAR_R, 0.074],
    // Lower armored nose & side sills
    [vF_L, vF_CTR, 0.072],
    [vF_CTR, vF_R, 0.072],
    [vF_L, vS_MID_L, 0.068],
    [vF_R, vS_MID_R, 0.068],
    [vS_MID_L, vS_REAR_L, 0.07],
    [vS_MID_R, vS_REAR_R, 0.07],
  ];
  for (const [p1, p2, w] of canopyStrutPairs) {
    airframe.add(makeCanopyStrut(p1, p2, w));
  }

  // =========================================================================
  // 3. HIGH SHOULDER-MOUNTED MAIN WINGS + OUTBOARD STABILIZER WINGLETS + PODS
  // =========================================================================
  // Broad shoulder-to-nacelle main wing spar (x = ±0.72 to ±2.52, terminating cleanly at inner shroud trunnion!)
  const makeWingGeo = (side: 1 | -1) => {
    const s = new THREE.Shape();
    if (side === 1) {
      s.moveTo(0, -0.74);
      s.lineTo(1.82, -0.46);
      s.lineTo(1.82, 0.42);
      s.lineTo(0, 0.88);
    } else {
      s.moveTo(0, 0.88);
      s.lineTo(-1.82, 0.42);
      s.lineTo(-1.82, -0.46);
      s.lineTo(0, -0.74);
    }
    s.closePath();
    const g = trackGeo(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.045,
        bevelSegments: 2,
      }),
    );
    g.rotateX(Math.PI / 2);
    return g;
  };

  const rightMainWing = new THREE.Mesh(makeWingGeo(1), bodyMat);
  rightMainWing.position.set(0.72, 0.72, 0.02);
  rightMainWing.castShadow = true;
  rightMainWing.receiveShadow = true;
  airframe.add(rightMainWing);

  const leftMainWing = new THREE.Mesh(makeWingGeo(-1), bodyMat);
  leftMainWing.position.set(-0.72, 0.72, 0.02);
  leftMainWing.castShadow = true;
  leftMainWing.receiveShadow = true;
  airframe.add(leftMainWing);

  // Under-wing tactical hardpoint pylons + twin micro-ordnance/sensor pods (inboard of ducts at x = ±1.76)
  const hardpointPylonGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.92));
  const rackBarGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.08, 0.24));
  const podBodyGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.38, 12));
  podBodyGeo.rotateX(Math.PI / 2);
  const podNoseGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.36, 12));
  podNoseGeo.rotateX(-Math.PI / 2);
  const podFinGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.24));

  for (const side of [-1, 1]) {
    const wpGroup = new THREE.Group();
    wpGroup.position.set(side * 1.76, 0.4, 0.02);

    const pylon = new THREE.Mesh(hardpointPylonGeo, darkArmorMat);
    pylon.position.set(0, 0.12, 0);
    wpGroup.add(pylon);

    const rack = new THREE.Mesh(rackBarGeo, gunmetalMat);
    rack.position.set(0, -0.04, 0.04);
    wpGroup.add(rack);

    for (const px of [-0.25, 0.25]) {
      const pod = new THREE.Group();
      pod.position.set(px, -0.14, 0.02);

      const pBody = new THREE.Mesh(podBodyGeo, ordnanceBodyMat);
      pBody.castShadow = true;
      pod.add(pBody);

      const pNose = new THREE.Mesh(podNoseGeo, steelMat);
      pNose.position.z = -0.87;
      pod.add(pNose);

      const finH = new THREE.Mesh(podFinGeo, darkArmorMat);
      finH.position.z = 0.56;
      pod.add(finH);

      const finV = new THREE.Mesh(podFinGeo, darkArmorMat);
      finV.position.z = 0.56;
      finV.rotation.z = Math.PI / 2;
      pod.add(finV);

      wpGroup.add(pod);
    }

    airframe.add(wpGroup);
  }

  // Outboard stub wings (x = ±5.24 to ±5.96) + sharp swept-back canted vertical wingtip stabilizer winglets
  const outerStubGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.11, 0.38));
  const outerBossGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12));
  outerBossGeo.rotateZ(Math.PI / 2);

  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0, -0.56);
  wingletShape.lineTo(0.4, 0.72);
  wingletShape.lineTo(0.66, 0.72);
  wingletShape.lineTo(0.42, -0.56);
  wingletShape.closePath();
  const wingletGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingletShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    }),
  );
  wingletGeo.translate(0, 0, -0.0275);
  wingletGeo.rotateY(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const outerBoss = new THREE.Mesh(outerBossGeo, steelMat);
    outerBoss.position.set(side * 5.28, 0.58, -0.02);
    airframe.add(outerBoss);

    const stub = new THREE.Mesh(outerStubGeo, bodyMat);
    stub.position.set(side * 5.62, 0.56, 0.02);
    stub.rotation.z = side * -0.06;
    airframe.add(stub);

    const winglet = new THREE.Mesh(wingletGeo, bodyMat);
    winglet.position.set(side * 5.96, 0.52, -0.22);
    winglet.rotation.z = side * -0.15;
    winglet.castShadow = true;
    airframe.add(winglet);
  }

  // =========================================================================
  // 4. TWIN MASSIVE TILT-ROTOR DUCTED FANS WITH 10-BLADE PITCHED PROPELLERS
  // =========================================================================
  const nacelles: THREE.Group[] = [];
  const rotors: THREE.Object3D[] = [];
  const verticalThrusterCones: THREE.Mesh[] = [];
  const verticalCoreCones: THREE.Mesh[] = [];

  // Thick sculpted aerodynamic armored shroud duct (Lathe profile, outer radius ~1.36, aperture ~1.04)
  const shroudPts: THREE.Vector2[] = [
    new THREE.Vector2(1.04, 0.22),
    new THREE.Vector2(1.12, 0.28),
    new THREE.Vector2(1.26, 0.27),
    new THREE.Vector2(1.36, 0.14),
    new THREE.Vector2(1.36, -0.14),
    new THREE.Vector2(1.24, -0.27),
    new THREE.Vector2(1.06, -0.26),
    new THREE.Vector2(1.02, -0.16),
    new THREE.Vector2(1.02, 0.16),
    new THREE.Vector2(1.04, 0.22),
  ];
  const shroudGeo = trackGeo(new THREE.LatheGeometry(shroudPts, 32));

  // Outer armored collar band & inner glowing rings
  const outerCollarGeo = trackGeo(new THREE.CylinderGeometry(1.375, 1.375, 0.18, 32, 1, true));
  const innerGlowUpperGeo = trackGeo(new THREE.TorusGeometry(1.045, 0.048, 12, 36));
  innerGlowUpperGeo.rotateX(Math.PI / 2);
  const innerGlowLowerGeo = trackGeo(new THREE.TorusGeometry(1.03, 0.036, 10, 36));
  innerGlowLowerGeo.rotateX(Math.PI / 2);
  const innerHaloGeo = trackGeo(new THREE.TorusGeometry(0.99, 0.09, 10, 36));
  innerHaloGeo.rotateX(Math.PI / 2);

  // Heavy sculpted turbine center spinner hub + glowing nose cap
  const spinnerPts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.34),
    new THREE.Vector2(0.14, 0.26),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.26, -0.12),
    new THREE.Vector2(0.21, -0.28),
    new THREE.Vector2(0.01, -0.34),
  ];
  const spinnerGeo = trackGeo(new THREE.LatheGeometry(spinnerPts, 18));
  const spinnerRingGeo = trackGeo(new THREE.TorusGeometry(0.15, 0.032, 10, 20));
  spinnerRingGeo.rotateX(Math.PI / 2);
  const statorStrutGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.06, 0.13));

  // Sculpted wide-chord scimitar propeller blade (10 blades per rotor!)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.18, -0.065);
  bladeShape.lineTo(0.46, -0.118);
  bladeShape.lineTo(0.84, -0.098);
  bladeShape.lineTo(0.99, -0.045);
  bladeShape.lineTo(1.01, 0.055);
  bladeShape.lineTo(0.82, 0.118);
  bladeShape.lineTo(0.42, 0.108);
  bladeShape.lineTo(0.18, 0.065);
  bladeShape.closePath();

  const scimitarBladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
  );
  scimitarBladeGeo.translate(0, 0, -0.014);
  // Rotate so blade spans along +X, chord along Z, thickness along Y, then pitch it!
  scimitarBladeGeo.rotateX(Math.PI / 2);

  const bladeTipTrimGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.038, 0.12));

  const blurDiscGeo = trackGeo(new THREE.RingGeometry(0.24, 1.0, 32));
  blurDiscGeo.rotateX(-Math.PI / 2);

  const trunnionShaftGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.44, 14));
  trunnionShaftGeo.rotateZ(Math.PI / 2);
  const trunnionCollarGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.34, 0.72));

  const outerPlumeGeo = trackGeo(new THREE.ConeGeometry(0.88, 2.75, 20, 1, true));
  outerPlumeGeo.translate(0, -1.375, 0);
  const corePlumeGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.85, 14, 1, true));
  corePlumeGeo.translate(0, -0.925, 0);

  const BLADE_COUNT = 10;

  for (const side of [-1, 1]) {
    const podGroup = new THREE.Group();
    podGroup.position.set(side * 3.88, 0.58, -0.02);

    // Heavy titanium tilt-trunnion linking main wing tip (x=±2.52) to inner shroud rim (x=±2.52)
    const trunnionShaft = new THREE.Mesh(trunnionShaftGeo, steelMat);
    trunnionShaft.position.set(side * -1.42, 0.02, 0);
    podGroup.add(trunnionShaft);

    const trunnionCollar = new THREE.Mesh(trunnionCollarGeo, darkArmorMat);
    trunnionCollar.position.set(side * -1.48, 0.04, 0);
    podGroup.add(trunnionCollar);

    // Articulated tilt-rotor nacelle housing
    const tiltUnit = new THREE.Group();

    const shroudMesh = new THREE.Mesh(shroudGeo, bodyMat);
    shroudMesh.castShadow = true;
    shroudMesh.receiveShadow = true;
    tiltUnit.add(shroudMesh);

    const outerCollar = new THREE.Mesh(outerCollarGeo, darkArmorMat);
    tiltUnit.add(outerCollar);

    // Luminous glowing electric-blue inner duct rings (signature look from reference image)
    const upperGlowRing = new THREE.Mesh(innerGlowUpperGeo, ductGlowMat);
    upperGlowRing.position.y = 0.16;
    tiltUnit.add(upperGlowRing);

    const lowerGlowRing = new THREE.Mesh(innerGlowLowerGeo, ductGlowMat);
    lowerGlowRing.position.y = -0.17;
    tiltUnit.add(lowerGlowRing);

    const glowHalo = new THREE.Mesh(innerHaloGeo, ductHaloMat);
    glowHalo.position.y = 0.14;
    tiltUnit.add(glowHalo);

    // Sculpted turbine center spinner + glowing cyan hub cap
    const spinner = new THREE.Mesh(spinnerGeo, gunmetalMat);
    tiltUnit.add(spinner);

    const spinnerGlow = new THREE.Mesh(spinnerRingGeo, ductGlowMat);
    spinnerGlow.position.y = 0.22;
    tiltUnit.add(spinnerGlow);

    // 3 structural stator vanes beneath the propeller hub
    for (let s = 0; s < 3; s++) {
      const strut = new THREE.Mesh(statorStrutGeo, darkArmorMat);
      strut.position.y = -0.18;
      strut.rotation.y = (s * Math.PI * 2) / 3 + (side > 0 ? 0.25 : -0.25);
      tiltUnit.add(strut);
    }

    // 10-BLADE HIGH-DENSITY PITCHED PROPELLER HUB
    const rotorHub = new THREE.Group();
    rotorHub.position.y = 0.03;
    const pitchAngle = side > 0 ? 0.46 : -0.46;

    for (let b = 0; b < BLADE_COUNT; b++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (b * Math.PI * 2) / BLADE_COUNT;

      const bladeMesh = new THREE.Mesh(scimitarBladeGeo, rotorBladeMat);
      bladeMesh.rotation.x = pitchAngle;
      bladeMesh.castShadow = true;
      bladePivot.add(bladeMesh);

      const tipTrim = new THREE.Mesh(bladeTipTrimGeo, bladeTipMat);
      tipTrim.position.set(0.92, 0, 0);
      tipTrim.rotation.x = pitchAngle;
      bladePivot.add(tipTrim);

      rotorHub.add(bladePivot);
    }
    tiltUnit.add(rotorHub);
    rotors.push(rotorHub);

    // Subtle high-RPM motion-blur disc behind blades
    const blurDisc = new THREE.Mesh(blurDiscGeo, rotorBlurMat);
    blurDisc.position.y = -0.02;
    tiltUnit.add(blurDisc);

    // Dual-layer volumetric vertical/forward plasma thruster plume
    const outerCone = new THREE.Mesh(outerPlumeGeo, thrusterMat);
    outerCone.position.y = -0.24;
    tiltUnit.add(outerCone);
    verticalThrusterCones.push(outerCone);

    const coreCone = new THREE.Mesh(corePlumeGeo, thrusterCoreMat);
    coreCone.position.y = -0.24;
    tiltUnit.add(coreCone);
    verticalCoreCones.push(coreCone);

    podGroup.add(tiltUnit);
    nacelles.push(tiltUnit);
    airframe.add(podGroup);
  }

  // =========================================================================
  // 5. TALL CANTED V-TAIL STABILIZERS WITH TACTICAL AMBER TIP ACCENTS
  // =========================================================================
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0);
  vTailShape.lineTo(1.22, 2.08);
  vTailShape.lineTo(1.74, 2.08);
  vTailShape.lineTo(1.38, 0);
  vTailShape.closePath();

  const vTailGeo = trackGeo(
    new THREE.ExtrudeGeometry(vTailShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 2,
    }),
  );
  vTailGeo.translate(0, 0, -0.05);
  vTailGeo.rotateY(-Math.PI / 2);

  const vTailTipGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.54));
  const rudderFlapGeo = trackGeo(new THREE.BoxGeometry(0.075, 1.65, 0.36));
  rudderFlapGeo.translate(0, 0, 0.18); // Pivot along leading hinge edge!
  const vTailRudders: {pivot: THREE.Group; side: 1 | -1}[] = [];

  for (const side of [-1, 1] as const) {
    const finGroup = new THREE.Group();
    finGroup.position.set(side * 0.34, 0.24, 2.18);
    finGroup.rotation.z = side * -0.62;

    const finMesh = new THREE.Mesh(vTailGeo, bodyMat);
    finMesh.castShadow = true;
    finGroup.add(finMesh);

    const tipAccent = new THREE.Mesh(vTailTipGeo, stencilAmberMat);
    tipAccent.position.set(0, 2.08, 1.48);
    finGroup.add(tipAccent);

    // Articulated trailing-edge V-tail ruddervator (deflects visibly on yaw/rudder & pitch!)
    const rudderPivot = new THREE.Group();
    rudderPivot.position.set(0, 1.02, 1.44);
    rudderPivot.rotation.x = 0.18;
    const rudderMesh = new THREE.Mesh(rudderFlapGeo, darkArmorMat);
    rudderPivot.add(rudderMesh);
    finGroup.add(rudderPivot);
    vTailRudders.push({pivot: rudderPivot, side});

    airframe.add(finGroup);
  }

  // Twin recessed rear stealth boost exhaust chutes + boost plumes
  const rearThrusterCones: THREE.Mesh[] = [];
  const rearNozGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.52));
  const rearThroatGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.08));
  const rearPlumeGeo = trackGeo(new THREE.ConeGeometry(0.24, 2.5, 14, 1, true));
  rearPlumeGeo.rotateX(Math.PI / 2);
  rearPlumeGeo.translate(0, 0, 1.25);

  for (const sx of [-0.34, 0.34]) {
    const noz = new THREE.Mesh(rearNozGeo, darkArmorMat);
    noz.position.set(sx, 0.08, 3.66);
    airframe.add(noz);

    const throat = new THREE.Mesh(rearThroatGeo, ductGlowMat);
    throat.position.set(sx, 0.08, 3.9);
    airframe.add(throat);

    const plume = new THREE.Mesh(rearPlumeGeo, thrusterMat);
    plume.position.set(sx, 0.08, 3.92);
    airframe.add(plume);
    rearThrusterCones.push(plume);
  }

  // =========================================================================
  // 6. UNDERSLUNG CHIN TACTICAL AUTOCANNON / FLIR TURRET & VHF ANTENNAS
  // =========================================================================
  const chinTurret = new THREE.Group();
  chinTurret.position.set(0, -0.76, -3.02);

  const turretDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.26, 12)),
    darkArmorMat,
  );
  chinTurret.add(turretDrum);

  const gunReceiver = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.54)),
    gunmetalMat,
  );
  gunReceiver.position.set(0, -0.14, -0.14);
  chinTurret.add(gunReceiver);

  const gunBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 1.05, 10)),
    gunmetalMat,
  );
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, -0.14, -0.82);
  chinTurret.add(gunBarrel);

  const muzzleBrake = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.16, 8)),
    steelMat,
  );
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, -0.14, -1.32);
  chinTurret.add(muzzleBrake);

  const flirLens = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.09, 10, 10)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x064e3b,
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
        roughness: 0.12,
        metalness: 0.85,
      }),
    ),
  );
  flirLens.position.set(0.14, -0.12, -0.34);
  chinTurret.add(flirLens);

  airframe.add(chinTurret);

  // Forward nose sensor pitot probes & dorsal VHF TAC-SCANNER antenna masts
  const pitotGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.42, 6));
  pitotGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const pitot = new THREE.Mesh(pitotGeo, steelMat);
    pitot.position.set(side * 0.44, -0.32, -3.54);
    airframe.add(pitot);
  }

  const antGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.58, 0.1));
  const ant1 = new THREE.Mesh(antGeo, darkArmorMat);
  ant1.position.set(-0.18, 1.38, 0.92);
  ant1.rotation.x = -0.28;
  airframe.add(ant1);

  const ant2 = new THREE.Mesh(antGeo, darkArmorMat);
  ant2.position.set(0.18, 1.24, 1.56);
  ant2.rotation.x = -0.36;
  airframe.add(ant2);

  // =========================================================================
  // 7. HEAVY TRICYCLE WHEELED LANDING GEAR (Grounded Exact Flush at y = 0.000)
  // =========================================================================
  // Nose twin-wheel gear (axle y = -1.08, tire radius = 0.20 => bottom = -1.28 => world y = 0.000!)
  const noseGearGroup = new THREE.Group();
  noseGearGroup.position.set(0, 0, -2.38);

  const noseUpperStrut = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.06, 0.34, 10)),
    darkArmorMat,
  );
  noseUpperStrut.position.y = -0.74;
  noseGearGroup.add(noseUpperStrut);

  const noseOleo = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 10)),
    steelMat,
  );
  noseOleo.position.y = -0.98;
  noseGearGroup.add(noseOleo);

  const noseAxle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 8)),
    steelMat,
  );
  noseAxle.rotation.z = Math.PI / 2;
  noseAxle.position.y = -1.08;
  noseGearGroup.add(noseAxle);

  const noseTireGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.13, 18));
  noseTireGeo.rotateZ(Math.PI / 2);
  const noseHubGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.142, 12));
  noseHubGeo.rotateZ(Math.PI / 2);

  for (const wx of [-0.12, 0.12]) {
    const tire = new THREE.Mesh(noseTireGeo, tireMat);
    tire.position.set(wx, -1.08, 0);
    tire.castShadow = true;
    noseGearGroup.add(tire);

    const hub = new THREE.Mesh(noseHubGeo, gunmetalMat);
    hub.position.set(wx, -1.08, 0);
    noseGearGroup.add(hub);
  }
  airframe.add(noseGearGroup);

  // Main splayed twin-wheel rear landing gear (axle y = -1.04, tire radius = 0.24 => bottom = -1.28 => world y = 0.000!)
  const mainTireGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 18));
  mainTireGeo.rotateZ(Math.PI / 2);
  const mainHubGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.172, 12));
  mainHubGeo.rotateZ(Math.PI / 2);
  const mainStrutGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.82, 10));
  const mainBraceGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 8));
  const mainAxleGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.42, 8));
  mainAxleGeo.rotateZ(Math.PI / 2);

  for (const side of [-1, 1]) {
    const gearGroup = new THREE.Group();
    gearGroup.position.set(0, 0, 0.68);

    const mainStrut = new THREE.Mesh(mainStrutGeo, darkArmorMat);
    mainStrut.position.set(side * 0.94, -0.74, 0);
    mainStrut.rotation.z = side * 0.52;
    gearGroup.add(mainStrut);

    const oleoCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 10)),
      steelMat,
    );
    oleoCollar.position.set(side * 1.08, -0.92, 0);
    oleoCollar.rotation.z = side * 0.52;
    gearGroup.add(oleoCollar);

    const dragBrace = new THREE.Mesh(mainBraceGeo, gunmetalMat);
    dragBrace.position.set(side * 0.92, -0.72, -0.26);
    dragBrace.rotation.x = 0.55;
    dragBrace.rotation.z = side * 0.34;
    gearGroup.add(dragBrace);

    const axle = new THREE.Mesh(mainAxleGeo, steelMat);
    axle.position.set(side * 1.18, -1.04, 0);
    gearGroup.add(axle);

    for (const offset of [-0.125, 0.125]) {
      const tire = new THREE.Mesh(mainTireGeo, tireMat);
      tire.position.set(side * 1.18 + offset, -1.04, 0);
      tire.castShadow = true;
      gearGroup.add(tire);

      const hub = new THREE.Mesh(mainHubGeo, gunmetalMat);
      hub.position.set(side * 1.18 + offset, -1.04, 0);
      gearGroup.add(hub);
    }

    airframe.add(gearGroup);
  }

  // =========================================================================
  // 8. NAVIGATION LIGHTS & DYNAMIC WINGTIP BOOST VAPOR TRAILS
  // =========================================================================
  const navGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 10));
  const portLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({color: 0xef4444})),
  );
  portLight.position.set(-5.94, 0.52, 0.08);
  airframe.add(portLight);

  const starboardLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({color: 0x22c55e})),
  );
  starboardLight.position.set(5.94, 0.52, 0.08);
  airframe.add(starboardLight);

  const strobeMat = trackMat(new THREE.MeshBasicMaterial({color: 0x22c55e}));
  const navStrobe = new THREE.Mesh(navGeo, strobeMat);
  navStrobe.position.set(0, 1.32, 0.55);
  airframe.add(navStrobe);

  const trailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#BAE6FD'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const trailGeo = trackGeo(new THREE.ConeGeometry(0.11, 5.4, 6, 1, true));
  trailGeo.rotateX(Math.PI / 2);
  trailGeo.translate(0, 0, 2.7);
  const wingtipTrails: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const trail = new THREE.Mesh(trailGeo, trailMat);
    trail.position.set(side * 5.92, 0.52, 0.34);
    airframe.add(trail);
    wingtipTrails.push(trail);
  }

  // Supersonic Prandtl-Glauert Mach vapor shock cone + red-hot afterburner heat rings
  const machConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E0F2FE'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const machConeGeo = trackGeo(new THREE.ConeGeometry(2.85, 4.2, 28, 1, true));
  machConeGeo.rotateX(-Math.PI / 2);
  const machCone = new THREE.Mesh(machConeGeo, machConeMat);
  machCone.position.set(0, 0.25, 0.65);
  machCone.visible = false;
  airframe.add(machCone);

  const hotRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FF6B1A'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const hotRingGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 20));
  const hotRings: THREE.Mesh[] = [];
  for (const sx of [-0.34, 0.34]) {
    const ring = new THREE.Mesh(hotRingGeo, hotRingMat);
    ring.position.set(sx, 0.08, 3.94);
    ring.visible = false;
    airframe.add(ring);
    hotRings.push(ring);
  }

  // =========================================================================
  // 9. CUSTOMIZATION & REAL-TIME FLIGHT ANIMATION
  // =========================================================================
  const applyCustomization = (c: AircraftCustomization) => {
    bodyMat.color.set(c.paintHex);
    const fin = FINISH_OPTIONS.find((f) => f.id === c.finish) ?? FINISH_OPTIONS[0];
    // Military RAM coating always stays matte / low-observable
    bodyMat.roughness = Math.max(0.54, fin.roughness);
    bodyMat.metalness = Math.min(0.42, fin.metalness);
    bodyMat.clearcoat = 0.1;

    const fx = THRUSTER_FX_OPTIONS.find((t) => t.id === c.thrusterFx) ?? THRUSTER_FX_OPTIONS[0];
    thrusterMat.color.set(fx.hex);
    ductGlowMat.color.set(fx.hex);
    ductGlowMat.emissive.set(fx.hex);
    ductHaloMat.color.set(fx.hex);
    rotorBlurMat.color.set(fx.hex);

    const interior = INTERIOR_OPTIONS.find((i) => i.id === c.interior) ?? INTERIOR_OPTIONS[0];
    interiorMat.color.set(interior.hex);
    cockpit.setAccentColor(fx.hex);
  };

  applyCustomization(customization);

  let currentTilt = 0.2;
  let currentRudderVisual = 0;
  let currentPitchVisual = 0;

  const updateVisuals: AircraftRig['updateVisuals'] = ({
    dt,
    elapsed,
    forwardSpeedRatio,
    verticalEffort,
    isBoosting,
    isLanded,
    turnInput = 0,
    pitchInput = 0,
  }) => {
    currentRudderVisual = THREE.MathUtils.damp(
      currentRudderVisual,
      isLanded ? 0 : THREE.MathUtils.clamp(turnInput, -1, 1),
      10,
      dt,
    );
    currentPitchVisual = THREE.MathUtils.damp(
      currentPitchVisual,
      isLanded ? 0 : THREE.MathUtils.clamp(pitchInput, -1, 1),
      10,
      dt,
    );

    // Tilt massive dual nacelles + subtle differential yaw thrust-vectoring during rudder turns!
    const targetTilt = isLanded
      ? 0.2
      : THREE.MathUtils.clamp(forwardSpeedRatio * 1.15, 0, 1) * (Math.PI * 0.46);
    currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 6.2, dt);

    for (let i = 0; i < nacelles.length; i++) {
      const sideSign = i === 0 ? -1 : 1;
      const diffYawTilt = isLanded ? 0 : currentRudderVisual * sideSign * 0.14;
      nacelles[i].rotation.x = currentTilt + diffYawTilt;
    }

    // Articulate V-tail ruddervators (yaw + pitch mixing) & animate cockpit HOTAS stick
    for (let i = 0; i < vTailRudders.length; i++) {
      const r = vTailRudders[i];
      r.pivot.rotation.y = currentRudderVisual * 0.46 + currentPitchVisual * r.side * 0.28;
    }
    cockpit.updateStick(dt, currentRudderVisual, currentPitchVisual);

    // Counter-rotate 10-blade pitched propellers smoothly (legible in hangar idle, ferocious in flight)
    const spinRate = isLanded
      ? 4.8
      : 24 + forwardSpeedRatio * 20 + verticalEffort * 12 + (isBoosting ? 22 : 0);
    for (let i = 0; i < rotors.length; i++) {
      rotors[i].rotation.y += spinRate * dt * (i % 2 === 0 ? 1 : -1);
    }

    // Subtle energy pulse on glowing inner duct rings & motion-blur disc
    const energyPulse = 0.5 + 0.5 * Math.sin(elapsed * (isBoosting ? 18 : 6.5));
    ductGlowMat.emissiveIntensity = isBoosting
      ? 3.1 + energyPulse * 0.6
      : isLanded
        ? 1.9 + energyPulse * 0.45
        : 2.3 + energyPulse * 0.5;
    ductHaloMat.opacity = isBoosting
      ? 0.72 + energyPulse * 0.16
      : isLanded
        ? 0.46 + energyPulse * 0.12
        : 0.56 + energyPulse * 0.14;
    rotorBlurMat.opacity = isLanded ? 0.04 : isBoosting ? 0.24 : 0.14 + forwardSpeedRatio * 0.08;

    // Scale twin massive thruster plumes + inner white-hot cores
    const vScale = isLanded
      ? 0.16
      : 0.52 + verticalEffort * 0.58 + (isBoosting ? 0.68 : 0) + Math.sin(elapsed * 32) * 0.06;
    for (let i = 0; i < verticalThrusterCones.length; i++) {
      verticalThrusterCones[i].scale.set(1, vScale, 1);
      verticalCoreCones[i].scale.set(1, vScale * 0.92, 1);
    }

    // Twin rear stealth boost plumes
    const rearScale = isLanded
      ? 0.04
      : 0.22 + forwardSpeedRatio * 0.72 + (isBoosting ? 1.48 : 0) + Math.sin(elapsed * 40) * 0.08;
    const rearWidth = isBoosting ? 1.25 : 0.85;
    for (let i = 0; i < rearThrusterCones.length; i++) {
      rearThrusterCones[i].scale.set(rearWidth, rearWidth, rearScale);
    }
    thrusterMat.opacity = isBoosting ? 0.92 : isLanded ? 0.22 : 0.66;
    thrusterCoreMat.opacity = isBoosting ? 0.88 : isLanded ? 0.18 : 0.54;

    // Wingtip G-vortex contrail ribbons flare during boost, high speed, OR hard banked rudder turns!
    const maneuverLoad =
      Math.abs(currentRudderVisual) * 0.65 + Math.abs(currentPitchVisual) * 0.55;
    const trailStrength = isLanded
      ? 0
      : isBoosting
        ? 0.56
        : THREE.MathUtils.clamp(
            (forwardSpeedRatio - 0.44) * 0.7 + maneuverLoad * forwardSpeedRatio * 0.55,
            0,
            0.48,
          );
    trailMat.opacity = trailStrength;
    const trailLen = isBoosting ? 2.2 : 0.7 + forwardSpeedRatio * 0.9 + maneuverLoad * 0.65;
    for (let i = 0; i < wingtipTrails.length; i++) {
      wingtipTrails[i].visible = trailStrength > 0.02;
      wingtipTrails[i].scale.set(isBoosting ? 1.35 : 0.9, isBoosting ? 1.35 : 0.9, trailLen);
    }

    // Supersonic Mach vapor shock cone & red-hot afterburner rings under high-speed boost
    const machAlpha =
      !isLanded && isBoosting && forwardSpeedRatio > 0.88
        ? THREE.MathUtils.clamp((forwardSpeedRatio - 0.88) * 0.95, 0, 0.34)
        : 0;
    machCone.visible = machAlpha > 0.01;
    if (machCone.visible) {
      machConeMat.opacity = machAlpha * (0.85 + 0.15 * Math.sin(elapsed * 42));
      const conePulse = 0.96 + 0.08 * Math.sin(elapsed * 34);
      machCone.scale.set(conePulse, conePulse, 0.95 + forwardSpeedRatio * 0.2);
    }
    const heatAlpha = !isLanded && isBoosting ? 0.72 + 0.2 * Math.sin(elapsed * 36) : 0;
    hotRingMat.opacity = heatAlpha;
    for (let i = 0; i < hotRings.length; i++) {
      hotRings[i].visible = heatAlpha > 0.02;
    }

    // Navigation strobe blink
    navStrobe.visible = (elapsed % 1.4) < 0.12;
  };

  let cockpitViewActive = false;
  const setCockpitView = (active: boolean) => {
    if (cockpitViewActive === active) return;
    cockpitViewActive = active;
    // Clear center sightline & eliminate interior bubble/glass glare in first-person cockpit mode
    centerMullion.visible = !active;
    canopyMesh.visible = !active;
    canopyMat.opacity = active ? 0.06 : canopyExternalOpacity;
    cockpit.setCockpitView(active);
  };

  const dispose = () => {
    cockpit.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    nacelles,
    rotors,
    thrusterCones: [...verticalThrusterCones, ...rearThrusterCones],
    navStrobe,
    cockpitAnchor,
    cockpitDashGlow,
    applyCustomization,
    setCockpitView,
    updateVisuals,
    dispose,
  };
}

/**
 * Builds an extruded wing/canard/fin planform for either left (-1) or right (+1) side
 * without ever using negative scale (which flips triangle winding and breaks PBR shading).
 */
function createSymmetricPlanformGeo(
  rightPoints: ReadonlyArray<readonly [number, number]>,
  side: -1 | 1,
  options: THREE.ExtrudeGeometryOptions,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const pts =
    side === 1
      ? rightPoints
      : [...rightPoints].reverse().map(([x, z]) => [-x, z] as const);
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, options);
  geo.rotateX(Math.PI / 2);
  const depth = options.depth ?? 0.1;
  geo.translate(0, depth * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 6th aircraft: KESTREL-V8 Razor — Twin-Boom Hyper-Sport Canard VTOL.
 * Sculpted supersonic needle-nose fuselage, recessed NACA side intakes, framed fighter canopy,
 * articulated forward canards, perfectly symmetric swept gull-wings with wing-root fairings &
 * winglets, tapered twin tail booms with elevated airfoil H-tail, deep-shroud 5-blade wingtip
 * tilt-rotors, and a central 6-blade vectored pusher fan with titanium afterburner petals.
 * Grounded flush at y = 0.000.
 */
function buildKestrelRazorRig(
  customization: AircraftCustomization,
  isSoftwareGl: boolean,
): AircraftRig {
  const root = new THREE.Group();
  root.name = 'aircraft_kestrel';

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

  // High-contrast calibrated PBR material palette (roughness separation >= 0.25)
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(customization.paintHex),
      metalness: 0.74,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#161D28'),
      metalness: 0.3,
      roughness: 0.54,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9AA7B8'),
      metalness: 0.88,
      roughness: 0.26,
    }),
  );

  const intakeDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#070A10'),
      metalness: 0.12,
      roughness: 0.88,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F59E0B'),
      metalness: 0.58,
      roughness: 0.24,
      emissive: new THREE.Color('#B45309'),
      emissiveIntensity: 0.32,
    }),
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E2E8F0'),
      metalness: 0.96,
      roughness: 0.12,
    }),
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#11141A'),
      metalness: 0.04,
      roughness: 0.9,
    }),
  );

  const canopyExternalOpacity = isSoftwareGl ? 0.5 : 0.4;
  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0A1C32'),
      metalness: 0.16,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: canopyExternalOpacity,
      depthWrite: false,
    }),
  );

  const canopyFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1B2432'),
      metalness: 0.7,
      roughness: 0.34,
    }),
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#111827'),
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const dashGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F59E0B'),
      emissive: new THREE.Color('#F59E0B'),
      emissiveIntensity: 1.65,
      roughness: 0.22,
    }),
  );

  const hudGlassMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const thrusterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#F59E0B'),
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const thrusterCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FFF7ED'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const rotorBlurMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#CBD5E1'),
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const bladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1F2937'),
      metalness: 0.72,
      roughness: 0.28,
    }),
  );

  const airframe = new THREE.Group();
  airframe.position.y = 1.08;
  root.add(airframe);

  // 1. SCULPTED SUPERSONIC FUSELAGE POD + DORSAL SPINE + VENTRAL KEEL + NACA SIDE INTAKES
  const podPts: THREE.Vector2[] = [
    new THREE.Vector2(0.015, -4.12),
    new THREE.Vector2(0.16, -3.72),
    new THREE.Vector2(0.36, -3.05),
    new THREE.Vector2(0.62, -2.05),
    new THREE.Vector2(0.84, -0.95),
    new THREE.Vector2(0.92, 0.18),
    new THREE.Vector2(0.88, 1.05),
    new THREE.Vector2(0.76, 1.68),
    new THREE.Vector2(0.58, 2.08),
    new THREE.Vector2(0.26, 2.22),
  ];
  const podGeo = trackGeo(new THREE.LatheGeometry(podPts, 32));
  podGeo.rotateX(Math.PI / 2);
  podGeo.scale(1.04, 0.64, 1.0);
  podGeo.computeVertexNormals();
  const podMesh = new THREE.Mesh(podGeo, bodyMat);
  podMesh.castShadow = true;
  podMesh.receiveShadow = true;
  airframe.add(podMesh);

  // Brushed titanium supersonic nose pitot probe & nose sensor collar
  const noseCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 0.34, 16)),
    carbonMat,
  );
  noseCollar.rotation.x = Math.PI / 2;
  noseCollar.position.set(0, -0.01, -3.86);
  airframe.add(noseCollar);

  const pitotProbe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.01, 0.026, 0.54, 10)),
    titaniumMat,
  );
  pitotProbe.rotation.x = Math.PI / 2;
  pitotProbe.position.set(0, -0.01, -4.28);
  airframe.add(pitotProbe);

  // Sculpted carbon ventral keel & tapered front aerodynamic splitter
  const keelShape = new THREE.Shape();
  keelShape.moveTo(0, -3.1);
  keelShape.lineTo(0.46, -1.9);
  keelShape.lineTo(0.62, 0.65);
  keelShape.lineTo(0.44, 1.82);
  keelShape.lineTo(-0.44, 1.82);
  keelShape.lineTo(-0.62, 0.65);
  keelShape.lineTo(-0.46, -1.9);
  keelShape.closePath();
  const keelGeo = trackGeo(
    new THREE.ExtrudeGeometry(keelShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  keelGeo.rotateX(Math.PI / 2);
  keelGeo.computeVertexNormals();
  const ventralKeel = new THREE.Mesh(keelGeo, carbonMat);
  ventralKeel.position.set(0, -0.44, 0);
  airframe.add(ventralKeel);

  // Underbody Venturi diffuser strakes aft
  const strakeGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.13, 0.72));
  for (const sx of [-0.26, 0, 0.26]) {
    const strake = new THREE.Mesh(strakeGeo, carbonMat);
    strake.position.set(sx, -0.52, 1.48);
    airframe.add(strake);
  }

  // Sculpted tapered dorsal spine fairing running aft from canopy to rear pusher nacelle
  const spinePts: THREE.Vector2[] = [
    new THREE.Vector2(0.04, -0.35),
    new THREE.Vector2(0.32, 0.05),
    new THREE.Vector2(0.3, 1.1),
    new THREE.Vector2(0.24, 1.88),
    new THREE.Vector2(0.06, 2.25),
  ];
  const spineGeo = trackGeo(new THREE.LatheGeometry(spinePts, 16));
  spineGeo.rotateX(Math.PI / 2);
  spineGeo.scale(1.0, 0.62, 1.0);
  spineGeo.computeVertexNormals();
  const dorsalSpine = new THREE.Mesh(spineGeo, bodyMat);
  dorsalSpine.position.set(0, 0.54, 0.18);
  dorsalSpine.castShadow = true;
  airframe.add(dorsalSpine);

  // Flush dorsal accent pin-stripe + 4 recessed titanium cooling louvers
  const dorsalTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.09, 0.035, 2.15)),
    accentMat,
  );
  dorsalTrim.position.set(0, 0.73, 0.96);
  airframe.add(dorsalTrim);

  const louverBaseGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.03, 0.14));
  const louverBarGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.03));
  for (let i = 0; i < 4; i++) {
    const lz = 0.56 + i * 0.3;
    const recess = new THREE.Mesh(louverBaseGeo, intakeDarkMat);
    recess.position.set(0, 0.68, lz);
    airframe.add(recess);
    const bar = new THREE.Mesh(louverBarGeo, titaniumMat);
    bar.position.set(0, 0.7, lz - 0.03);
    bar.rotation.x = 0.3;
    airframe.add(bar);
  }

  // Twin sculpted side NACA jet-intake cowls with titanium lips & deep turbine throats
  const intakeOuterPts: THREE.Vector2[] = [
    new THREE.Vector2(0.22, -0.92),
    new THREE.Vector2(0.3, -0.58),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.24, 0.85),
    new THREE.Vector2(0.08, 1.15),
  ];
  const intakeCowlGeo = trackGeo(new THREE.LatheGeometry(intakeOuterPts, 18));
  intakeCowlGeo.rotateX(Math.PI / 2);
  intakeCowlGeo.scale(0.84, 0.94, 1.0);
  intakeCowlGeo.computeVertexNormals();

  const intakeLipGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.032, 10, 20));
  intakeLipGeo.scale(0.84, 0.94, 1.0);
  const intakeThroatGeo = trackGeo(new THREE.CircleGeometry(0.2, 18));
  intakeThroatGeo.scale(0.84, 0.94, 1.0);

  for (const side of [-1, 1]) {
    const intakeGroup = new THREE.Group();
    intakeGroup.position.set(side * 0.86, 0.02, 0.36);
    intakeGroup.rotation.y = side * -0.05;

    const cowl = new THREE.Mesh(intakeCowlGeo, carbonMat);
    cowl.castShadow = true;
    intakeGroup.add(cowl);

    const lip = new THREE.Mesh(intakeLipGeo, titaniumMat);
    lip.position.z = -0.9;
    intakeGroup.add(lip);

    const throat = new THREE.Mesh(intakeThroatGeo, intakeDarkMat);
    throat.position.z = -0.89;
    throat.rotation.y = Math.PI;
    intakeGroup.add(throat);

    // Subtle fuselage chine accent pinstripe running forward from intake lip
    const pinStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.032, 0.055, 2.35)),
      accentMat,
    );
    pinStripe.position.set(side * 0.82, 0.07, -0.98);
    pinStripe.rotation.y = side * 0.14;
    airframe.add(pinStripe);

    airframe.add(intakeGroup);
  }

  // 2. STREAMLINED FIGHTER-GRADE GLASS CANOPY & CURVED PANORAMIC COCKPIT
  const cockpit = buildStreamlinedCockpit({
    style: 'sport',
    interiorMat,
    trimMat: carbonMat,
    accentMat,
    dashGlowMat,
    scale: 0.96,
  });
  cockpit.group.position.set(0, 0.22, -1.24);
  airframe.add(cockpit.group);
  const {cockpitAnchor, cockpitDashGlow} = cockpit;

  // Sleek wrap-around smoked polycarbonate canopy + precision dark anodized canopy rails & bow
  const canopyGeo = trackGeo(
    new THREE.SphereGeometry(0.73, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
  );
  canopyGeo.scale(0.92, 0.64, 2.28);
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
  canopyMesh.position.set(0, 0.2, -1.04);
  canopyMesh.renderOrder = 3;
  airframe.add(canopyMesh);

  // Canopy base sill frame ring
  const canopySillGeo = trackGeo(new THREE.TorusGeometry(0.72, 0.036, 10, 32));
  canopySillGeo.rotateX(Math.PI / 2);
  canopySillGeo.scale(0.92, 1.0, 2.26);
  const canopySill = new THREE.Mesh(canopySillGeo, canopyFrameMat);
  canopySill.position.set(0, 0.22, -1.04);
  airframe.add(canopySill);

  // Structural canopy center-aft roll arch (hidden in cockpit view so view stays wide open)
  const canopyArchGeo = trackGeo(new THREE.TorusGeometry(0.58, 0.035, 10, 22, Math.PI));
  canopyArchGeo.scale(1.06, 0.78, 1.0);
  const canopyArch = new THREE.Mesh(canopyArchGeo, canopyFrameMat);
  canopyArch.position.set(0, 0.22, -0.64);
  canopyArch.rotation.x = -0.18;
  airframe.add(canopyArch);

  // 3. PERFECTLY SYMMETRIC ARTICULATED FORWARD SWEPT CANARDS (Zero negative scale!)
  const canardPlanform: ReadonlyArray<readonly [number, number]> = [
    [0.0, -0.34],
    [0.32, -0.24],
    [1.76, 0.22],
    [1.72, 0.44],
    [0.0, 0.34],
  ];
  const canardExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.022,
    bevelSegments: 2,
  };
  const canardPivots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const cPivot = new THREE.Group();
    cPivot.position.set(side * 0.44, 0.02, -2.56);
    cPivot.rotation.z = side * 0.07;

    const cGeo = trackGeo(createSymmetricPlanformGeo(canardPlanform, side, canardExtrudeOpts));
    const cMesh = new THREE.Mesh(cGeo, bodyMat);
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    cPivot.add(cMesh);

    // Carbon leading-edge strip along canard sweep
    const cLead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.78, 0.048, 0.065)),
      carbonMat,
    );
    cLead.position.set(side * 0.9, 0.0, -0.05);
    cLead.rotation.y = side * -0.28;
    cPivot.add(cLead);

    airframe.add(cPivot);
    canardPivots.push(cPivot);
  }

  // 4. PERFECTLY SYMMETRIC SWEPT GULL-WINGS + ROOT FILLETS + FLAPERONS + WINGLETS
  const mainWingPlanform: ReadonlyArray<readonly [number, number]> = [
    [0.0, -1.04],
    [1.15, -0.58],
    [4.72, 0.68],
    [4.72, 1.32],
    [1.75, 1.08],
    [0.0, 1.06],
  ];
  const mainWingExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.135,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.048,
    bevelSegments: 3,
  };

  // Wing-root strake fairing planform (blends fuselage smoothly into wing root)
  const rootFilletPlanform: ReadonlyArray<readonly [number, number]> = [
    [0.0, -1.35],
    [0.68, -0.78],
    [0.72, 1.15],
    [0.0, 1.38],
  ];

  // Swept upturned aerodynamic winglet outboard of wingtip tilt-rotor
  const wingletShape = new THREE.Shape();
  wingletShape.moveTo(0, 0);
  wingletShape.lineTo(0.46, 0.72);
  wingletShape.lineTo(0.84, 0.72);
  wingletShape.lineTo(0.68, 0);
  wingletShape.closePath();
  const wingletGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingletShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    }),
  );
  wingletGeo.translate(0, 0, -0.0275);
  wingletGeo.rotateY(-Math.PI / 2);
  wingletGeo.computeVertexNormals();

  const aileronPivots: THREE.Group[] = [];
  const aileronGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.055, 0.24));
  aileronGeo.translate(0, 0, 0.12);

  for (const side of [-1, 1] as const) {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(side * 0.66, 0.08, 0.08);
    wingGroup.rotation.z = side * 0.055;

    // Main painted airfoil wing (exact symmetric normals!)
    const wGeo = trackGeo(createSymmetricPlanformGeo(mainWingPlanform, side, mainWingExtrudeOpts));
    const wMesh = new THREE.Mesh(wGeo, bodyMat);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    wingGroup.add(wMesh);

    // Wing-root blended carbon aerodynamic fillet
    const filletGeo = trackGeo(
      createSymmetricPlanformGeo(rootFilletPlanform, side, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      }),
    );
    const filletMesh = new THREE.Mesh(filletGeo, carbonMat);
    filletMesh.position.set(side * -0.08, 0.01, 0);
    wingGroup.add(filletMesh);

    // Crisp carbon leading-edge slat bar along main sweep
    const leadSlat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.82, 0.085, 0.12)),
      carbonMat,
    );
    leadSlat.position.set(side * 2.86, 0.0, 0.01);
    leadSlat.rotation.y = side * -0.34;
    wingGroup.add(leadSlat);

    // Symmetrical flush upper livery stripe running cleanly across each wing
    const wingAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.45, 0.02, 0.13)),
      accentMat,
    );
    wingAccent.position.set(side * 2.58, 0.112, 0.36);
    wingAccent.rotation.y = side * -0.34;
    wingGroup.add(wingAccent);

    // Articulated trailing-edge flaperon/aileron
    const ailPivot = new THREE.Group();
    ailPivot.position.set(side * 3.18, 0.0, 1.15);
    ailPivot.rotation.y = side * -0.08;
    const ailMesh = new THREE.Mesh(aileronGeo, carbonMat);
    ailPivot.add(ailMesh);
    wingGroup.add(ailPivot);
    aileronPivots.push(ailPivot);

    airframe.add(wingGroup);
  }

  // 5. SCULPTED TAPERED TWIN TAIL BOOMS + CANTED FINS + AIRFOIL ELEVATED H-TAIL
  const boomPts: THREE.Vector2[] = [
    new THREE.Vector2(0.06, -0.58),
    new THREE.Vector2(0.24, -0.15),
    new THREE.Vector2(0.26, 0.85),
    new THREE.Vector2(0.22, 2.25),
    new THREE.Vector2(0.16, 3.45),
    new THREE.Vector2(0.05, 3.85),
  ];
  const boomGeo = trackGeo(new THREE.LatheGeometry(boomPts, 18));
  boomGeo.rotateX(Math.PI / 2);
  boomGeo.scale(0.88, 1.08, 1.0);
  boomGeo.computeVertexNormals();

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.88, 1.56);
  finShape.lineTo(1.42, 1.56);
  finShape.lineTo(1.22, 0);
  finShape.closePath();
  const finGeo = trackGeo(
    new THREE.ExtrudeGeometry(finShape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.024,
      bevelSegments: 2,
    }),
  );
  finGeo.translate(0, 0, -0.041);
  finGeo.rotateY(-Math.PI / 2);
  finGeo.computeVertexNormals();

  const rudderPivots: THREE.Group[] = [];
  const rudderGeo = trackGeo(new THREE.BoxGeometry(0.058, 1.24, 0.28));
  rudderGeo.translate(0, 0, 0.14);

  for (const side of [-1, 1] as const) {
    const boom = new THREE.Mesh(boomGeo, bodyMat);
    boom.position.set(side * 1.96, 0.2, 0.62);
    boom.castShadow = true;
    boom.receiveShadow = true;
    airframe.add(boom);

    // Carbon boom-to-wing mounting collar & crisp lateral accent stripe
    const boomCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.27, 0.29, 0.9, 14)),
      carbonMat,
    );
    boomCollar.rotation.x = Math.PI / 2;
    boomCollar.position.set(side * 1.96, 0.18, 0.92);
    airframe.add(boomCollar);

    const boomStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.08, 2.75)),
      accentMat,
    );
    boomStripe.position.set(side * 2.16, 0.22, 2.35);
    airframe.add(boomStripe);

    // Canted vertical stabilizer fin + carbon leading-edge trim
    const fin = new THREE.Mesh(finGeo, bodyMat);
    fin.position.set(side * 1.96, 0.3, 2.98);
    fin.rotation.z = side * -0.13;
    fin.castShadow = true;
    fin.receiveShadow = true;
    airframe.add(fin);

    // Articulated trailing-edge rudder
    const rPivot = new THREE.Group();
    rPivot.position.set(side * 2.05, 1.02, 4.2);
    rPivot.rotation.z = side * -0.13;
    const rMesh = new THREE.Mesh(rudderGeo, carbonMat);
    rPivot.add(rMesh);
    airframe.add(rPivot);
    rudderPivots.push(rPivot);
  }

  // Elevated airfoil-profile H-tail horizontal bridge linking the twin vertical fins
  const hTailShape = new THREE.Shape();
  hTailShape.moveTo(-2.22, -0.3);
  hTailShape.lineTo(2.22, -0.3);
  hTailShape.lineTo(2.14, 0.26);
  hTailShape.lineTo(-2.14, 0.26);
  hTailShape.closePath();
  const hTailGeo = trackGeo(
    new THREE.ExtrudeGeometry(hTailShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
  );
  hTailGeo.rotateX(Math.PI / 2);
  hTailGeo.translate(0, 0.0425, 0);
  hTailGeo.computeVertexNormals();
  const hBridge = new THREE.Mesh(hTailGeo, carbonMat);
  hBridge.position.set(0, 1.82, 3.98);
  hBridge.castShadow = true;
  hBridge.receiveShadow = true;
  airframe.add(hBridge);

  const hBridgeTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.32, 0.045, 0.1)),
    accentMat,
  );
  hBridgeTrim.position.set(0, 1.855, 3.68);
  airframe.add(hBridgeTrim);

  // Articulated H-tail trailing elevator (pitches smoothly with pitchInput)
  const elevatorPivot = new THREE.Group();
  elevatorPivot.position.set(0, 1.82, 4.26);
  const elevatorGeo = trackGeo(new THREE.BoxGeometry(3.84, 0.055, 0.22));
  elevatorGeo.translate(0, 0, 0.11);
  elevatorPivot.add(new THREE.Mesh(elevatorGeo, bodyMat));
  airframe.add(elevatorPivot);

  // 6. DEEP-SHROUD TWIN WINGTIP TILT-ROTORS + REAR 6-BLADE VECTORED PUSHER WITH JET PETALS
  const nacelles: THREE.Group[] = [];
  const rotors: THREE.Object3D[] = [];
  const thrusterCones: THREE.Mesh[] = [];
  const thrusterCores: THREE.Mesh[] = [];

  // Deep machined carbon shroud profile (Lathe collar instead of thin torus!)
  const shroudPts: THREE.Vector2[] = [
    new THREE.Vector2(0.7, -0.22),
    new THREE.Vector2(0.84, -0.18),
    new THREE.Vector2(0.88, 0.0),
    new THREE.Vector2(0.84, 0.18),
    new THREE.Vector2(0.7, 0.22),
    new THREE.Vector2(0.67, 0.16),
    new THREE.Vector2(0.67, -0.16),
    new THREE.Vector2(0.7, -0.22),
  ];
  const wingShroudGeo = trackGeo(new THREE.LatheGeometry(shroudPts, 28));
  wingShroudGeo.computeVertexNormals();

  const wingInnerRingGeo = trackGeo(new THREE.TorusGeometry(0.69, 0.028, 8, 28));
  wingInnerRingGeo.rotateX(Math.PI / 2);

  const statorVaneGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.036, 0.055));
  const rotorHubGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.19, 0.42, 16));
  const rotorSpinnerGeo = trackGeo(new THREE.ConeGeometry(0.15, 0.24, 16));
  const sweptBladeGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.024, 0.11));
  sweptBladeGeo.translate(0.32, 0, 0);
  const rotorBlurGeo = trackGeo(new THREE.CircleGeometry(0.64, 24));
  rotorBlurGeo.rotateX(-Math.PI / 2);

  const vPlumeGeo = trackGeo(new THREE.ConeGeometry(0.56, 2.25, 16, 1, true));
  vPlumeGeo.translate(0, -1.125, 0);
  const vCoreGeo = trackGeo(new THREE.ConeGeometry(0.28, 1.45, 12, 1, true));
  vCoreGeo.translate(0, -0.725, 0);

  const pivotArmGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.44, 12));
  pivotArmGeo.rotateZ(Math.PI / 2);

  for (const side of [-1, 1] as const) {
    const pod = new THREE.Group();
    pod.position.set(side * 5.66, 0.36, 1.06);

    // Titanium wingtip pivot axle connecting wing to tilt shroud
    const axle = new THREE.Mesh(pivotArmGeo, titaniumMat);
    axle.position.set(side * -0.62, 0, 0);
    pod.add(axle);

    // Swept outboard carbon winglet mounted cleanly on the outer tip of the pod frame
    const wl = new THREE.Mesh(wingletGeo, carbonMat);
    wl.position.set(side * 0.88, -0.02, -0.26);
    wl.rotation.z = side * -0.2;
    wl.castShadow = true;
    pod.add(wl);

    const tilt = new THREE.Group();
    const shroud = new THREE.Mesh(wingShroudGeo, carbonMat);
    shroud.castShadow = true;
    shroud.receiveShadow = true;
    tilt.add(shroud);

    // Metallic titanium top lip + glowing accent inner ring
    const topLip = new THREE.Mesh(wingInnerRingGeo, titaniumMat);
    topLip.position.y = 0.21;
    tilt.add(topLip);

    const gRing = new THREE.Mesh(wingInnerRingGeo, accentMat);
    gRing.position.y = -0.18;
    tilt.add(gRing);

    // 2 crossed structural stator support vanes inside lower shroud
    for (let v = 0; v < 2; v++) {
      const vane = new THREE.Mesh(statorVaneGeo, titaniumMat);
      vane.position.y = -0.13;
      vane.rotation.y = (v * Math.PI) / 2;
      tilt.add(vane);
    }

    tilt.add(new THREE.Mesh(rotorHubGeo, titaniumMat));
    const cap = new THREE.Mesh(rotorSpinnerGeo, chromeMat);
    cap.position.y = 0.32;
    tilt.add(cap);

    // 5 pitched swept carbon blades
    const rHub = new THREE.Group();
    for (let b = 0; b < 5; b++) {
      const bl = new THREE.Mesh(sweptBladeGeo, bladeMat);
      bl.rotation.y = (b * Math.PI * 2) / 5;
      bl.rotation.x = 0.22;
      rHub.add(bl);
    }
    tilt.add(rHub);
    rotors.push(rHub);

    // Subtle translucent rotor blur disc
    const blurDisc = new THREE.Mesh(rotorBlurGeo, rotorBlurMat);
    blurDisc.position.y = 0.04;
    tilt.add(blurDisc);

    // Outer plasma plume + bright inner core
    const plume = new THREE.Mesh(vPlumeGeo, thrusterMat);
    plume.position.y = -0.22;
    tilt.add(plume);
    thrusterCones.push(plume);

    const core = new THREE.Mesh(vCoreGeo, thrusterCoreMat);
    core.position.y = -0.22;
    tilt.add(core);
    thrusterCores.push(core);

    pod.add(tilt);
    nacelles.push(tilt);
    airframe.add(pod);
  }

  // Central Rear High-Bypass 6-Blade Pusher Ducted Fan + Variable-Petal Afterburner Exhaust
  const rearDuctGroup = new THREE.Group();
  rearDuctGroup.position.set(0, 0.14, 2.46);

  const rearShroudPts: THREE.Vector2[] = [
    new THREE.Vector2(0.86, -0.44),
    new THREE.Vector2(1.06, -0.32),
    new THREE.Vector2(1.08, 0.14),
    new THREE.Vector2(0.96, 0.48),
    new THREE.Vector2(0.84, 0.48),
    new THREE.Vector2(0.84, -0.38),
    new THREE.Vector2(0.86, -0.44),
  ];
  const rearShroudGeo = trackGeo(new THREE.LatheGeometry(rearShroudPts, 32));
  rearShroudGeo.rotateX(Math.PI / 2);
  rearShroudGeo.computeVertexNormals();
  const rearShroud = new THREE.Mesh(rearShroudGeo, carbonMat);
  rearShroud.castShadow = true;
  rearDuctGroup.add(rearShroud);

  // Brushed titanium intake lip & aft accent halo ring
  const rearIntakeLip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.94, 0.045, 10, 32)),
    titaniumMat,
  );
  rearIntakeLip.position.z = -0.42;
  rearDuctGroup.add(rearIntakeLip);

  const rearAccentRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.88, 0.036, 10, 32)),
    accentMat,
  );
  rearAccentRing.position.z = 0.46;
  rearDuctGroup.add(rearAccentRing);

  // 12 overlapping articulated titanium turkey-feather afterburner nozzle petals
  const petalGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.035, 0.46));
  const petalPivots: THREE.Group[] = [];
  for (let p = 0; p < 12; p++) {
    const angle = (p * Math.PI * 2) / 12;
    const pGroup = new THREE.Group();
    pGroup.rotation.z = angle;
    const petalPivot = new THREE.Group();
    petalPivot.position.set(0, 0.88, 0.46);
    const petalMesh = new THREE.Mesh(petalGeo, p % 2 === 0 ? titaniumMat : carbonMat);
    petalMesh.position.z = 0.2;
    petalPivot.add(petalMesh);
    pGroup.add(petalPivot);
    rearDuctGroup.add(pGroup);
    petalPivots.push(petalPivot);
  }

  const rearSpinner = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.92, 16)),
    titaniumMat,
  );
  rearSpinner.rotation.x = Math.PI / 2;
  rearSpinner.position.z = 0.28;
  rearDuctGroup.add(rearSpinner);

  const rearRotorHub = new THREE.Group();
  const rearBladeGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.14, 0.028));
  rearBladeGeo.translate(0.4, 0, 0);
  for (let b = 0; b < 6; b++) {
    const rb = new THREE.Mesh(rearBladeGeo, bladeMat);
    rb.rotation.z = (b * Math.PI * 2) / 6;
    rb.rotation.y = 0.28;
    rearRotorHub.add(rb);
  }
  rearDuctGroup.add(rearRotorHub);

  // Dual-layer rear afterburner exhaust cone (outer plasma + inner incandescent white-hot core)
  const rearPlumeGeo = trackGeo(new THREE.ConeGeometry(0.72, 4.1, 20, 1, true));
  rearPlumeGeo.rotateX(Math.PI / 2);
  rearPlumeGeo.translate(0, 0, 2.05);
  const rearPlume = new THREE.Mesh(rearPlumeGeo, thrusterMat);
  rearPlume.position.z = 0.48;
  rearDuctGroup.add(rearPlume);
  thrusterCones.push(rearPlume);

  const rearCoreGeo = trackGeo(new THREE.ConeGeometry(0.36, 2.65, 14, 1, true));
  rearCoreGeo.rotateX(Math.PI / 2);
  rearCoreGeo.translate(0, 0, 1.325);
  const rearCore = new THREE.Mesh(rearCoreGeo, thrusterCoreMat);
  rearCore.position.z = 0.5;
  rearDuctGroup.add(rearCore);
  thrusterCores.push(rearCore);

  const hotRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FF6B1A'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const hotRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.74, 0.07, 10, 28)),
    hotRingMat,
  );
  hotRing.position.z = 0.54;
  hotRing.visible = false;
  rearDuctGroup.add(hotRing);

  airframe.add(rearDuctGroup);

  // 7. REALISTIC TRICYCLE LANDING GEAR WITH OLEO PISTONS, ALLOY HUBS & NOSE TAXI LIGHT
  // Grounded flush at y = 0.000 (airframe.y = 1.08, wheel center at y = -0.90, tire radius = 0.18)
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.13, 18));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.142, 12));
  rimGeo.rotateZ(Math.PI / 2);
  const upperStrutGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.052, 0.34, 10));
  const oleoPistonGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.32, 10));
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8));

  // Nose landing gear + warm LED taxi lamp
  const noseUpper = new THREE.Mesh(upperStrutGeo, carbonMat);
  noseUpper.position.set(0, -0.58, -2.55);
  airframe.add(noseUpper);
  const nosePiston = new THREE.Mesh(oleoPistonGeo, chromeMat);
  nosePiston.position.set(0, -0.76, -2.55);
  airframe.add(nosePiston);
  const noseBrace = new THREE.Mesh(braceGeo, titaniumMat);
  noseBrace.position.set(0, -0.62, -2.36);
  noseBrace.rotation.x = 0.62;
  airframe.add(noseBrace);
  const noseTire = new THREE.Mesh(tireGeo, tireMat);
  noseTire.position.set(0, -0.9, -2.55);
  airframe.add(noseTire);
  const noseRim = new THREE.Mesh(rimGeo, titaniumMat);
  noseRim.position.set(0, -0.9, -2.55);
  airframe.add(noseRim);

  const taxiLamp = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.045, 10, 10)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
  );
  taxiLamp.position.set(0, -0.68, -2.62);
  airframe.add(taxiLamp);

  // Main rear landing gear struts + side torque braces + alloy rims
  for (const side of [-1, 1] as const) {
    const mainUpper = new THREE.Mesh(upperStrutGeo, carbonMat);
    mainUpper.position.set(side * 1.12, -0.58, 0.85);
    mainUpper.rotation.z = side * 0.26;
    airframe.add(mainUpper);

    const mainPiston = new THREE.Mesh(oleoPistonGeo, chromeMat);
    mainPiston.position.set(side * 1.2, -0.76, 0.85);
    mainPiston.rotation.z = side * 0.26;
    airframe.add(mainPiston);

    const mainBrace = new THREE.Mesh(braceGeo, titaniumMat);
    mainBrace.position.set(side * 0.96, -0.6, 0.85);
    mainBrace.rotation.z = side * -0.58;
    airframe.add(mainBrace);

    const mainTire = new THREE.Mesh(tireGeo, tireMat);
    mainTire.position.set(side * 1.26, -0.9, 0.85);
    airframe.add(mainTire);

    const mainRim = new THREE.Mesh(rimGeo, titaniumMat);
    mainRim.position.set(side * 1.26, -0.9, 0.85);
    airframe.add(mainRim);
  }

  // 8. RECESSED NAVIGATION LIGHTS, WINGTIP VORTEX TRAILS & MACH VAPOR CONE
  const navGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 10));
  const portLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 })),
  );
  portLight.position.set(-6.54, 0.36, 1.02);
  airframe.add(portLight);
  const stbdLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e })),
  );
  stbdLight.position.set(6.54, 0.36, 1.02);
  airframe.add(stbdLight);
  const navStrobe = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff })),
  );
  navStrobe.position.set(0, 1.93, 3.98);
  airframe.add(navStrobe);

  const trailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E2F4FF'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const trailGeo = trackGeo(new THREE.ConeGeometry(0.11, 6.4, 6, 1, true));
  trailGeo.rotateX(Math.PI / 2);
  trailGeo.translate(0, 0, 3.2);
  const wingtipTrails: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const tr = new THREE.Mesh(trailGeo, trailMat);
    tr.position.set(side * 6.45, 0.96, 1.48);
    airframe.add(tr);
    wingtipTrails.push(tr);
  }

  const machConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E0F2FE'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const machConeGeo = trackGeo(new THREE.ConeGeometry(2.75, 4.2, 32, 1, true));
  machConeGeo.rotateX(-Math.PI / 2);
  const machCone = new THREE.Mesh(machConeGeo, machConeMat);
  machCone.position.set(0, 0.2, 0.55);
  machCone.visible = false;
  airframe.add(machCone);

  const applyCustomization = (c: AircraftCustomization) => {
    bodyMat.color.set(c.paintHex);
    const fin = FINISH_OPTIONS.find((f) => f.id === c.finish) ?? FINISH_OPTIONS[0];
    bodyMat.roughness = fin.roughness;
    bodyMat.metalness = fin.metalness;
    bodyMat.clearcoat = fin.clearcoat;

    const skin = SKIN_OPTIONS.find((s) => s.id === c.skin) ?? SKIN_OPTIONS[0];
    accentMat.color.set(skin.accentHex);
    accentMat.emissive.set(skin.accentHex);
    accentMat.emissiveIntensity = c.skin === 'stealth_grid' ? 0.14 : 0.38;

    const fx = THRUSTER_FX_OPTIONS.find((t) => t.id === c.thrusterFx) ?? THRUSTER_FX_OPTIONS[0];
    thrusterMat.color.set(fx.hex);

    const interior = INTERIOR_OPTIONS.find((i) => i.id === c.interior) ?? INTERIOR_OPTIONS[0];
    interiorMat.color.set(interior.hex);
    cockpit.setAccentColor(interior.dashHex);
  };
  applyCustomization(customization);

  let currentTilt = 0;
  let currentRudder = 0;
  let currentPitch = 0;
  let currentPetalAngle = 0;

  const updateVisuals: AircraftRig['updateVisuals'] = ({
    dt,
    elapsed,
    forwardSpeedRatio,
    verticalEffort,
    isBoosting,
    isLanded,
    turnInput = 0,
    pitchInput = 0,
  }) => {
    const targetTilt = isLanded
      ? 0
      : THREE.MathUtils.clamp(forwardSpeedRatio * 1.15, 0, 1) * (Math.PI * 0.47);
    currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 7.0, dt);
    currentRudder = THREE.MathUtils.damp(currentRudder, isLanded ? 0 : turnInput, 10, dt);
    currentPitch = THREE.MathUtils.damp(currentPitch, isLanded ? 0 : pitchInput, 10, dt);

    // Variable-geometry afterburner nozzle petals flare open under boost
    const targetPetal = isBoosting ? -0.22 : isLanded ? 0.16 : 0.08 - forwardSpeedRatio * 0.14;
    currentPetalAngle = THREE.MathUtils.damp(currentPetalAngle, targetPetal, 11, dt);
    for (let i = 0; i < petalPivots.length; i++) {
      petalPivots[i].rotation.x = currentPetalAngle;
    }

    for (let i = 0; i < nacelles.length; i++) {
      nacelles[i].rotation.x = currentTilt;
    }
    for (let i = 0; i < rudderPivots.length; i++) {
      rudderPivots[i].rotation.y = currentRudder * 0.42;
    }
    // Forward canards & elevated H-tail elevator pitch smoothly with control stick
    for (let i = 0; i < canardPivots.length; i++) {
      canardPivots[i].rotation.x = -currentPitch * 0.24;
    }
    elevatorPivot.rotation.x = currentPitch * 0.34;
    // Asymmetric wing flaperon deflection on roll/turn
    if (aileronPivots.length === 2) {
      aileronPivots[0].rotation.x = -currentRudder * 0.3;
      aileronPivots[1].rotation.x = currentRudder * 0.3;
    }
    // Live HOTAS stick animation inside cockpit
    cockpit.updateStick(dt, currentRudder, currentPitch);

    const spinRate = isLanded
      ? 6.0
      : 30 + forwardSpeedRatio * 26 + verticalEffort * 14 + (isBoosting ? 34 : 0);
    for (let i = 0; i < rotors.length; i++) {
      rotors[i].rotation.y += spinRate * dt * (i % 2 === 0 ? 1 : -1);
    }
    rearRotorHub.rotation.z += spinRate * 1.18 * dt;
    rotorBlurMat.opacity = isLanded ? 0.04 : isBoosting ? 0.26 : 0.12 + forwardSpeedRatio * 0.08;

    const vScale = isLanded
      ? 0.14
      : 0.44 + verticalEffort * 0.56 + (isBoosting ? 0.72 : 0) + Math.sin(elapsed * 34) * 0.05;
    thrusterCones[0].scale.set(1, vScale, 1);
    thrusterCones[1].scale.set(1, vScale, 1);
    thrusterCores[0].scale.set(1, vScale * 0.9, 1);
    thrusterCores[1].scale.set(1, vScale * 0.9, 1);

    const rScale = isLanded
      ? 0.08
      : 0.36 + forwardSpeedRatio * 0.88 + (isBoosting ? 1.85 : 0) + Math.sin(elapsed * 48) * 0.09;
    const rWidth = isBoosting ? 1.32 : 0.9;
    thrusterCones[2].scale.set(rWidth, rWidth, rScale);
    thrusterCores[2].scale.set(isBoosting ? 1.24 : 0.82, isBoosting ? 1.24 : 0.82, rScale * 0.95);
    thrusterMat.opacity = isBoosting ? 0.95 : isLanded ? 0.22 : 0.66;
    thrusterCoreMat.opacity = isBoosting ? 0.94 : isLanded ? 0.16 : 0.52;

    const maneuverLoad = Math.abs(currentRudder);
    const trailStrength = isLanded
      ? 0
      : isBoosting
        ? 0.66
        : THREE.MathUtils.clamp((forwardSpeedRatio - 0.42) * 0.75 + maneuverLoad * 0.3, 0, 0.44);
    trailMat.opacity = trailStrength;
    const trailLen = isBoosting ? 2.6 : 0.75 + forwardSpeedRatio * 0.95 + maneuverLoad * 0.5;
    for (let i = 0; i < wingtipTrails.length; i++) {
      wingtipTrails[i].visible = trailStrength > 0.02;
      wingtipTrails[i].scale.set(isBoosting ? 1.35 : 0.85, isBoosting ? 1.35 : 0.85, trailLen);
    }

    const machAlpha =
      !isLanded && isBoosting && forwardSpeedRatio > 0.84
        ? THREE.MathUtils.clamp((forwardSpeedRatio - 0.84) * 0.95, 0, 0.38)
        : 0;
    machCone.visible = machAlpha > 0.01;
    if (machCone.visible) {
      machConeMat.opacity = machAlpha * (0.85 + 0.15 * Math.sin(elapsed * 44));
      const p = 0.96 + 0.08 * Math.sin(elapsed * 36);
      machCone.scale.set(p, p, 0.95 + forwardSpeedRatio * 0.22);
    }
    const heatAlpha = !isLanded && isBoosting ? 0.82 + 0.18 * Math.sin(elapsed * 40) : 0;
    hotRingMat.opacity = heatAlpha;
    hotRing.visible = heatAlpha > 0.02;

    navStrobe.visible = (elapsed % 1.3) < 0.12;
  };

  let cockpitActive = false;
  const setCockpitView = (active: boolean) => {
    if (cockpitActive === active) return;
    cockpitActive = active;
    canopyMesh.visible = !active;
    canopyArch.visible = !active;
    canopyMat.opacity = active ? 0.06 : canopyExternalOpacity;
    cockpit.setCockpitView(active);
  };

  const dispose = () => {
    cockpit.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    nacelles,
    rotors,
    thrusterCones,
    navStrobe,
    cockpitAnchor,
    cockpitDashGlow,
    applyCustomization,
    setCockpitView,
    updateVisuals,
    dispose,
  };
}

/**
 * Builds a translucent holographic cyan Ghost Aircraft rig for obstacle course PB racing.
 */
export interface GhostAircraftRig {
  root: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function createGhostAircraftRig(): GhostAircraftRig {
  const root = new THREE.Group();
  root.name = 'ghost_racer_aircraft';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mats.push(holoMat);

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.52,
    wireframe: true,
    depthWrite: false,
  });
  mats.push(wireMat);

  const bodyGeo = new THREE.ConeGeometry(0.95, 6.8, 12);
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.scale(1.05, 0.58, 1.0);
  geos.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, holoMat);
  body.position.y = 1.05;
  root.add(body);
  const bodyWire = new THREE.Mesh(bodyGeo, wireMat);
  bodyWire.position.y = 1.05;
  root.add(bodyWire);

  const wingGeo = new THREE.BoxGeometry(9.6, 0.14, 1.85);
  geos.push(wingGeo);
  const wing = new THREE.Mesh(wingGeo, holoMat);
  wing.position.set(0, 1.15, 0.45);
  root.add(wing);

  const vFinGeo = new THREE.BoxGeometry(0.1, 1.55, 1.4);
  geos.push(vFinGeo);
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(vFinGeo, holoMat);
    fin.position.set(s * 1.15, 1.65, 2.65);
    fin.rotation.z = s * -0.45;
    root.add(fin);
  }

  const trailGeo = new THREE.ConeGeometry(0.55, 6.2, 12, 1, true);
  trailGeo.rotateX(Math.PI / 2);
  trailGeo.translate(0, 0, 3.1);
  geos.push(trailGeo);
  const trail = new THREE.Mesh(trailGeo, holoMat);
  trail.position.set(0, 1.05, 3.3);
  root.add(trail);

  return {
    root,
    update: (elapsed: number) => {
      const pulse = 0.82 + 0.18 * Math.sin(elapsed * 8.5);
      holoMat.opacity = 0.26 * pulse;
      wireMat.opacity = 0.48 * pulse;
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Builds a high-detail 14+ part composite procedural futuristic luxury electric VTOL aircraft.
 * Pivoted so landing skids touch y = 0 cleanly with zero floating.
 * Local orientation: -Z is forward nose, +Y is up, +X is starboard/right.
 */
export function buildAircraftRig(
  frameType: AircraftFrameType,
  customization: AircraftCustomization,
  isSoftwareGl: boolean,
): AircraftRig {
  if (frameType === 'stealth') {
    return buildStealthGunshipRig(customization, isSoftwareGl);
  }
  if (frameType === 'kestrel') {
    return buildKestrelRazorRig(customization, isSoftwareGl);
  }

  const root = new THREE.Group();
  root.name = `aircraft_${frameType}`;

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

  // Core customizable PBR materials
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(customization.paintHex),
      metalness: 0.78,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141A24'),
      metalness: 0.65,
      roughness: 0.42,
    }),
  );

  const accentStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38BDF8'),
      metalness: 0.55,
      roughness: 0.25,
      emissive: new THREE.Color('#0C4A6E'),
      emissiveIntensity: 0.35,
    }),
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E2E8F0'),
      metalness: 0.94,
      roughness: 0.14,
    }),
  );

  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0A192F'),
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 0.44,
      depthWrite: false,
    }),
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#111827'),
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const dashGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38BDF8'),
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );

  const thrusterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const rotorBladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1E293B'),
      metalness: 0.7,
      roughness: 0.3,
    }),
  );

  // Frame-specific geometric proportions
  const isValkyrie = frameType === 'valkyrie';
  const isEclipse = frameType === 'eclipse';
  const isApex = frameType === 'apex';
  const isStealth = false;

  const fuselageLen = isValkyrie ? 7.6 : isStealth ? 7.4 : isApex ? 7.2 : 6.4;
  const fuselageWidth = isValkyrie ? 2.25 : isStealth ? 2.05 : isEclipse ? 1.65 : 1.85;
  const wingSpan = isValkyrie ? 10.6 : isStealth ? 10.2 : isApex ? 9.8 : isEclipse ? 8.8 : 9.4;

  // Offset body up so landing skids rest cleanly on y = 0
  const airframe = new THREE.Group();
  airframe.position.y = 1.05;
  root.add(airframe);

  // 1. PRIMARY SILHOUETTE: Sculpted Lathe Fuselage (faceted 6-sided stealth chine for military VTOL)
  const lathePts: THREE.Vector2[] = isStealth
    ? [
        new THREE.Vector2(0.01, -fuselageLen * 0.58),
        new THREE.Vector2(fuselageWidth * 0.28, -fuselageLen * 0.42),
        new THREE.Vector2(fuselageWidth * 0.56, -fuselageLen * 0.14),
        new THREE.Vector2(fuselageWidth * 0.58, fuselageLen * 0.12),
        new THREE.Vector2(fuselageWidth * 0.44, fuselageLen * 0.36),
        new THREE.Vector2(fuselageWidth * 0.24, fuselageLen * 0.52),
        new THREE.Vector2(0.04, fuselageLen * 0.56),
      ]
    : [
        new THREE.Vector2(0.01, -fuselageLen * 0.55),
        new THREE.Vector2(fuselageWidth * 0.22, -fuselageLen * 0.46),
        new THREE.Vector2(fuselageWidth * 0.44, -fuselageLen * 0.28),
        new THREE.Vector2(fuselageWidth * 0.52, -fuselageLen * 0.05),
        new THREE.Vector2(fuselageWidth * 0.49, fuselageLen * 0.16),
        new THREE.Vector2(fuselageWidth * 0.32, fuselageLen * 0.36),
        new THREE.Vector2(fuselageWidth * 0.16, fuselageLen * 0.52),
        new THREE.Vector2(0.02, fuselageLen * 0.58),
      ];
  const fuselageGeo = trackGeo(new THREE.LatheGeometry(lathePts, isStealth ? 6 : 24));
  fuselageGeo.rotateX(Math.PI / 2);
  if (isStealth) {
    fuselageGeo.rotateZ(Math.PI / 6);
    fuselageGeo.scale(1.08, 0.58, 1.0);
  } else {
    fuselageGeo.scale(1.0, isValkyrie ? 0.84 : 0.72, 1.0);
  }
  const fuselageMesh = new THREE.Mesh(fuselageGeo, bodyMat);
  fuselageMesh.castShadow = true;
  fuselageMesh.receiveShadow = true;
  airframe.add(fuselageMesh);

  // Military stealth extras: angular chine side armor, chin FLIR sensor turret, & VHF TAC-SCANNER mast
  if (isStealth) {
    const chineGeo = trackGeo(new THREE.BoxGeometry(fuselageWidth * 1.18, 0.16, fuselageLen * 0.52));
    const chine = new THREE.Mesh(chineGeo, bodyMat);
    chine.position.set(0, -0.06, -0.15);
    chine.castShadow = true;
    airframe.add(chine);

    // Chin FLIR optical targeting turret
    const flirHousing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 8)),
      trimMat,
    );
    flirHousing.position.set(0, -0.44, -fuselageLen * 0.32);
    airframe.add(flirHousing);

    const flirLens = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 10, 10)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x064e3b,
          emissive: 0x10b981,
          emissiveIntensity: 0.7,
          roughness: 0.15,
          metalness: 0.8,
        }),
      ),
    );
    flirLens.position.set(0, -0.54, -fuselageLen * 0.34);
    airframe.add(flirLens);

    // Dual VHF TAC-SCANNER antenna masts on dorsal spine
    const antGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.025, 0.72, 6));
    const ant1 = new THREE.Mesh(antGeo, trimMat);
    ant1.position.set(-0.22, 0.78, 1.4);
    ant1.rotation.x = -0.22;
    airframe.add(ant1);
    const ant2 = new THREE.Mesh(antGeo, trimMat);
    ant2.position.set(0.22, 0.72, 1.85);
    ant2.rotation.x = -0.32;
    airframe.add(ant2);
  }

  // 2. LOWER CHIN BELLY FAIRING & VENTRAL KEEL
  const bellyGeo = trackGeo(
    new THREE.BoxGeometry(fuselageWidth * 0.62, 0.34, fuselageLen * 0.64),
  );
  const bellyMesh = new THREE.Mesh(bellyGeo, trimMat);
  bellyMesh.position.set(0, -0.44, 0.2);
  airframe.add(bellyMesh);

  // 3. LIVERY ACCENT DORSAL SPINE & SIDE STRIPES
  const spineGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.16, fuselageLen * 0.58));
  const spineMesh = new THREE.Mesh(spineGeo, accentStripeMat);
  spineMesh.position.set(0, fuselageWidth * 0.35 + 0.04, 0.72);
  airframe.add(spineMesh);

  const sideStripeGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.11, fuselageLen * 0.54));
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(sideStripeGeo, accentStripeMat);
    stripe.position.set(side * (fuselageWidth * 0.48), 0.06, 0.15);
    airframe.add(stripe);
  }

  // 4. STREAMLINED LUXURY CABIN & PANORAMIC OLED AVIONICS (visible through canopy & in Cockpit Camera)
  const cockpit = buildStreamlinedCockpit({
    style: isStealth ? 'stealth' : 'luxury',
    interiorMat,
    trimMat,
    accentMat: accentStripeMat,
    dashGlowMat,
    scale: 1.02,
  });
  cockpit.group.position.set(0, 0.2, -0.95);
  airframe.add(cockpit.group);
  const {cockpitAnchor, cockpitDashGlow} = cockpit;

  // 5. PANORAMIC GLASS CANOPY DOME (angular ballistic smoked visor on Stealth VTOL)
  const canopyGeo = trackGeo(
    new THREE.SphereGeometry(
      fuselageWidth * (isStealth ? 0.43 : 0.47),
      isStealth ? 6 : 24,
      isStealth ? 4 : 16,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.55,
    ),
  );
  canopyGeo.scale(0.92, isStealth ? 0.58 : 0.72, isStealth ? 1.95 : 1.85);
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
  canopyMesh.position.set(0, isStealth ? 0.14 : 0.18, -0.82);
  canopyMesh.renderOrder = 3;
  airframe.add(canopyMesh);

  // Canopy structural arch frame
  const archGeo = trackGeo(
    new THREE.TorusGeometry(fuselageWidth * 0.44, 0.048, 8, isStealth ? 6 : 24, Math.PI),
  );
  const archMesh = new THREE.Mesh(archGeo, trimMat);
  archMesh.position.set(0, isStealth ? 0.16 : 0.22, -0.38);
  archMesh.scale.set(0.95, isStealth ? 0.64 : 0.78, 1);
  airframe.add(archMesh);

  // 6. SCULPTED EXTRUDED MAIN WINGS (Symmetric outward normals on Left & Right — no negative scale)
  const halfSpan = wingSpan * 0.5;
  const sweepZ = isEclipse ? -0.95 : isStealth ? 1.35 : isApex ? 1.55 : 0.85;
  const wingPlanformPts: ReadonlyArray<readonly [number, number]> = [
    [0, isStealth ? -1.1 : -0.85],
    [halfSpan, sweepZ - 0.35],
    [halfSpan, sweepZ + (isStealth ? 0.28 : 0.42)],
    [0, isStealth ? 1.15 : 0.95],
  ];
  const wingExtrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  };

  const rightWingGeo = trackGeo(createSymmetricPlanformGeo(wingPlanformPts, 1, wingExtrudeOpts));
  const rightWing = new THREE.Mesh(rightWingGeo, bodyMat);
  rightWing.position.set(fuselageWidth * 0.28, 0.08, 0.1);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  airframe.add(rightWing);

  const leftWingGeo = trackGeo(createSymmetricPlanformGeo(wingPlanformPts, -1, wingExtrudeOpts));
  const leftWing = new THREE.Mesh(leftWingGeo, bodyMat);
  leftWing.position.set(-fuselageWidth * 0.28, 0.08, 0.1);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  airframe.add(leftWing);

  // Forward Canards for Apex & Eclipse
  if (isApex || isEclipse) {
    const canardGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.08, 0.52));
    const canard = new THREE.Mesh(canardGeo, trimMat);
    canard.position.set(0, 0.02, -fuselageLen * 0.3);
    airframe.add(canard);
  }

  // 7. V-TAIL STABILIZERS
  const tailFinShape = new THREE.Shape();
  tailFinShape.moveTo(0, 0);
  tailFinShape.lineTo(1.55, 1.35);
  tailFinShape.lineTo(2.05, 1.35);
  tailFinShape.lineTo(1.25, 0);
  tailFinShape.closePath();

  const tailFinGeo = trackGeo(
    new THREE.ExtrudeGeometry(tailFinShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    }),
  );
  tailFinGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(tailFinGeo, bodyMat);
    fin.position.set(side * 0.32, 0.12, fuselageLen * 0.28);
    fin.rotation.z = side * -0.46;
    fin.castShadow = true;
    airframe.add(fin);
  }

  // 8. FOUR TILTING VTOL ELECTRIC DUCTED-FAN NACELLES
  const nacelles: THREE.Group[] = [];
  const rotors: THREE.Object3D[] = [];
  const thrusterCones: THREE.Mesh[] = [];

  const nacelleCoords: [number, number, number][] = [
    [-halfSpan * 0.72, 0.12, -0.55 + sweepZ * 0.35],
    [halfSpan * 0.72, 0.12, -0.55 + sweepZ * 0.35],
    [-halfSpan * 0.92, 0.22, 0.8 + sweepZ * 0.65],
    [halfSpan * 0.92, 0.22, 0.8 + sweepZ * 0.65],
  ];

  const ductRingGeo = trackGeo(
    new THREE.TorusGeometry(0.68, isStealth ? 0.13 : 0.11, isStealth ? 6 : 12, isStealth ? 6 : 24),
  );
  ductRingGeo.rotateX(Math.PI / 2);

  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.42, isStealth ? 6 : 14));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.03, 0.13));
  const glowRingGeo = trackGeo(
    new THREE.TorusGeometry(0.58, 0.035, 8, isStealth ? 6 : 24),
  );
  glowRingGeo.rotateX(Math.PI / 2);
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.48, 1.9, 16, 1, true));
  coneGeo.translate(0, -0.95, 0);

  for (const [nx, ny, nz] of nacelleCoords) {
    const podGroup = new THREE.Group();
    podGroup.position.set(nx, ny, nz);

    // Pylon mount
    const pylonGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.14, 0.34));
    const pylon = new THREE.Mesh(pylonGeo, trimMat);
    pylon.position.set(nx > 0 ? -0.35 : 0.35, 0, 0);
    podGroup.add(pylon);

    // Tilting duct housing
    const tiltUnit = new THREE.Group();
    const ductRing = new THREE.Mesh(ductRingGeo, trimMat);
    ductRing.castShadow = true;
    tiltUnit.add(ductRing);

    const outerAccent = new THREE.Mesh(glowRingGeo, accentStripeMat);
    outerAccent.position.y = 0.06;
    tiltUnit.add(outerAccent);

    const hub = new THREE.Mesh(hubGeo, chromeMat);
    tiltUnit.add(hub);

    // 3-blade rotor assembly
    const rotorHub = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, rotorBladeMat);
      blade.rotation.y = (b * Math.PI) / 3;
      rotorHub.add(blade);
    }
    tiltUnit.add(rotorHub);
    rotors.push(rotorHub);

    // Luminous thruster exhaust plume
    const cone = new THREE.Mesh(coneGeo, thrusterMat);
    cone.position.y = -0.18;
    tiltUnit.add(cone);
    thrusterCones.push(cone);

    podGroup.add(tiltUnit);
    nacelles.push(tiltUnit);
    airframe.add(podGroup);
  }

  // Rear primary boost exhaust core (twin rectangular stealth nozzles on military VTOL)
  if (isStealth) {
    const stealthNozGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.22, 0.58));
    for (const sx of [-0.42, 0.42]) {
      const noz = new THREE.Mesh(stealthNozGeo, trimMat);
      noz.position.set(sx, 0.02, fuselageLen * 0.52);
      airframe.add(noz);
    }
  } else {
    const rearNozzleGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.55, 16));
    rearNozzleGeo.rotateX(Math.PI / 2);
    const rearNozzle = new THREE.Mesh(rearNozzleGeo, chromeMat);
    rearNozzle.position.set(0, 0.02, fuselageLen * 0.52);
    airframe.add(rearNozzle);
  }

  const rearPlumeGeo = trackGeo(new THREE.ConeGeometry(0.32, 2.8, 16, 1, true));
  rearPlumeGeo.rotateX(Math.PI / 2);
  rearPlumeGeo.translate(0, 0, 1.4);
  const rearPlume = new THREE.Mesh(rearPlumeGeo, thrusterMat);
  rearPlume.position.set(0, 0.02, fuselageLen * 0.56);
  airframe.add(rearPlume);
  thrusterCones.push(rearPlume);

  // 9. TWIN LANDING SKIDS & STRUTS (matte tactical skids on stealth VTOL)
  const skidGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 10));
  skidGeo.rotateX(Math.PI / 2);
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.85, 8));

  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(skidGeo, isStealth ? trimMat : chromeMat);
    skid.position.set(side * 1.05, -0.99, -0.15);
    airframe.add(skid);

    for (const sz of [-1.05, 0.85]) {
      const strut = new THREE.Mesh(strutGeo, trimMat);
      strut.position.set(side * 0.86, -0.62, sz);
      strut.rotation.z = side * 0.38;
      airframe.add(strut);
    }
  }

  // 10. NAVIGATION LIGHTS (Port Red, Starboard Green, Dorsal Strobe)
  const navGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));
  const portLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({color: 0xef4444})),
  );
  portLight.position.set(-halfSpan - 0.15, 0.18, sweepZ + 0.15);
  airframe.add(portLight);

  const starboardLight = new THREE.Mesh(
    navGeo,
    trackMat(new THREE.MeshBasicMaterial({color: 0x22c55e})),
  );
  starboardLight.position.set(halfSpan + 0.15, 0.18, sweepZ + 0.15);
  airframe.add(starboardLight);

  const strobeMat = trackMat(new THREE.MeshBasicMaterial({color: isStealth ? 0x22c55e : 0xffffff}));
  const navStrobe = new THREE.Mesh(navGeo, strobeMat);
  navStrobe.position.set(0, 0.72, fuselageLen * 0.25);
  airframe.add(navStrobe);

  // 11. DYNAMIC WINGTIP VAPOR / BOOST TRAILS (stretches behind wingtips at cruise & boost)
  const trailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E2F4FF'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const trailGeo = trackGeo(new THREE.ConeGeometry(0.11, 5.4, 6, 1, true));
  trailGeo.rotateX(Math.PI / 2);
  trailGeo.translate(0, 0, 2.7);
  const wingtipTrails: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const trail = new THREE.Mesh(trailGeo, trailMat);
    trail.position.set(side * (halfSpan + 0.08), 0.16, sweepZ + 0.25);
    airframe.add(trail);
    wingtipTrails.push(trail);
  }

  // Supersonic Prandtl-Glauert Mach vapor shock cone & red-hot afterburner exhaust ring
  const machConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E0F2FE'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const machConeGeo = trackGeo(new THREE.ConeGeometry(2.55, 3.9, 26, 1, true));
  machConeGeo.rotateX(-Math.PI / 2);
  const machCone = new THREE.Mesh(machConeGeo, machConeMat);
  machCone.position.set(0, 0.16, 0.55);
  machCone.visible = false;
  airframe.add(machCone);

  const hotRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FF6B1A'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const hotRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.055, 10, 24)), hotRingMat);
  hotRing.position.set(0, 0.02, fuselageLen * 0.57);
  hotRing.visible = false;
  airframe.add(hotRing);

  // Customization applier
  const applyCustomization = (c: AircraftCustomization) => {
    bodyMat.color.set(c.paintHex);
    const fin = FINISH_OPTIONS.find((f) => f.id === c.finish) ?? FINISH_OPTIONS[0];
    if (isStealth) {
      // Military RAM coating always stays matte / low-observable
      bodyMat.roughness = Math.max(0.58, fin.roughness);
      bodyMat.metalness = Math.min(0.42, fin.metalness);
      bodyMat.clearcoat = 0.08;
    } else {
      bodyMat.roughness = fin.roughness;
      bodyMat.metalness = fin.metalness;
      bodyMat.clearcoat = fin.clearcoat;
    }

    const skin = SKIN_OPTIONS.find((s) => s.id === c.skin) ?? SKIN_OPTIONS[0];
    accentStripeMat.color.set(isStealth ? '#4B5563' : skin.accentHex);
    accentStripeMat.emissive.set(isStealth ? '#14532D' : skin.accentHex);
    accentStripeMat.emissiveIntensity = isStealth ? 0.18 : c.skin === 'stealth_grid' ? 0.12 : 0.42;

    const fx = THRUSTER_FX_OPTIONS.find((t) => t.id === c.thrusterFx) ?? THRUSTER_FX_OPTIONS[0];
    thrusterMat.color.set(fx.hex);

    const interior = INTERIOR_OPTIONS.find((i) => i.id === c.interior) ?? INTERIOR_OPTIONS[0];
    interiorMat.color.set(interior.hex);
    cockpit.setAccentColor(isStealth ? '#22C55E' : interior.dashHex);
  };

  applyCustomization(customization);

  let currentTilt = 0;

  const updateVisuals: AircraftRig['updateVisuals'] = ({
    dt,
    elapsed,
    forwardSpeedRatio,
    verticalEffort,
    isBoosting,
    isLanded,
    turnInput = 0,
    pitchInput = 0,
  }) => {
    cockpit.updateStick(dt, isLanded ? 0 : turnInput, isLanded ? 0 : pitchInput);
    // Tilt nacelles from vertical (0 rad) to forward thrust (Math.PI * 0.45) as speed builds
    const targetTilt = isLanded
      ? 0
      : THREE.MathUtils.clamp(forwardSpeedRatio * 1.15, 0, 1) * (Math.PI * 0.46);
    currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 6.5, dt);

    for (const n of nacelles) {
      n.rotation.x = currentTilt;
    }

    // Spin ducted fan rotors rapidly
    const spinRate = isLanded ? 6.5 : 28 + forwardSpeedRatio * 22 + verticalEffort * 14 + (isBoosting ? 24 : 0);
    for (let i = 0; i < rotors.length; i++) {
      rotors[i].rotation.y += spinRate * dt * (i % 2 === 0 ? 1 : -1);
    }

    // Scale thruster plumes with vertical effort and boost
    const vScale = isLanded
      ? 0.18
      : 0.45 + verticalEffort * 0.55 + (isBoosting ? 0.65 : 0) + Math.sin(elapsed * 32) * 0.06;

    for (let i = 0; i < 4; i++) {
      thrusterCones[i].scale.set(1, vScale, 1);
    }
    // Rear boost plume
    const rearScale = isLanded
      ? 0.05
      : 0.25 + forwardSpeedRatio * 0.75 + (isBoosting ? 1.45 : 0) + Math.sin(elapsed * 40) * 0.08;
    thrusterCones[4].scale.set(isBoosting ? 1.25 : 0.85, isBoosting ? 1.25 : 0.85, rearScale);
    thrusterMat.opacity = isBoosting ? 0.92 : isLanded ? 0.22 : 0.62;

    // Wingtip contrail ribbons appear cleanly above 50% speed or during boost
    const trailStrength = isLanded
      ? 0
      : isBoosting
        ? 0.52
        : THREE.MathUtils.clamp((forwardSpeedRatio - 0.48) * 0.75, 0, 0.34);
    trailMat.opacity = trailStrength;
    const trailLen = isBoosting ? 2.1 : 0.65 + forwardSpeedRatio * 0.85;
    for (let i = 0; i < wingtipTrails.length; i++) {
      wingtipTrails[i].visible = trailStrength > 0.02;
      wingtipTrails[i].scale.set(isBoosting ? 1.35 : 0.85, isBoosting ? 1.35 : 0.85, trailLen);
    }

    // Supersonic Mach vapor shock cone & hot afterburner ring at high boost speeds
    const machAlpha =
      !isLanded && isBoosting && forwardSpeedRatio > 0.88
        ? THREE.MathUtils.clamp((forwardSpeedRatio - 0.88) * 0.95, 0, 0.34)
        : 0;
    machCone.visible = machAlpha > 0.01;
    if (machCone.visible) {
      machConeMat.opacity = machAlpha * (0.85 + 0.15 * Math.sin(elapsed * 42));
      const p = 0.96 + 0.08 * Math.sin(elapsed * 34);
      machCone.scale.set(p, p, 0.95 + forwardSpeedRatio * 0.2);
    }
    const heatAlpha = !isLanded && isBoosting ? 0.72 + 0.2 * Math.sin(elapsed * 38) : 0;
    hotRingMat.opacity = heatAlpha;
    hotRing.visible = heatAlpha > 0.02;

    // Navigation strobe blink
    const blink = (elapsed % 1.4) < 0.12;
    navStrobe.visible = blink;
  };

  let civCockpitActive = false;
  const setCockpitView = (active: boolean) => {
    if (civCockpitActive === active) return;
    civCockpitActive = active;
    canopyMesh.visible = !active;
    archMesh.visible = !active;
    cockpit.setCockpitView(active);
  };

  const dispose = () => {
    cockpit.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    nacelles,
    rotors,
    thrusterCones,
    navStrobe,
    cockpitAnchor,
    cockpitDashGlow,
    applyCustomization,
    setCockpitView,
    updateVisuals,
    dispose,
  };
}
