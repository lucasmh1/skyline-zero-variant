import * as THREE from 'three';

export type CockpitStyle = 'luxury' | 'sport' | 'stealth';

export interface StreamlinedCockpitRig {
  group: THREE.Group;
  cockpitAnchor: THREE.Object3D;
  cockpitDashGlow: THREE.Mesh;
  stickPivot: THREE.Group;
  hudCombiner: THREE.Mesh;
  setCockpitView: (active: boolean) => void;
  setAccentColor: (hex: string) => void;
  updateStick: (dt: number, stickX: number, stickY: number) => void;
  dispose: () => void;
}

/**
 * Generates a high-resolution procedural panoramic OLED glass-cockpit avionics texture
 * (artificial horizon, curved RPM/boost arcs, coastal tactical radar, altitude & power tapes).
 */
function createPanoramicAvionicsTexture(style: CockpitStyle): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep anti-reflective OLED obsidian glass substrate
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#040914');
    bg.addColorStop(0.5, '#071222');
    bg.addColorStop(1, '#030711');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    const primary =
      style === 'stealth' ? '#34D399' : style === 'sport' ? '#38BDF8' : '#7DD3FC';
    const secondary =
      style === 'stealth' ? '#10B981' : style === 'sport' ? '#F59E0B' : '#38BDF8';
    const soft =
      style === 'stealth'
        ? 'rgba(52, 211, 153, 0.22)'
        : style === 'sport'
          ? 'rgba(56, 189, 248, 0.24)'
          : 'rgba(125, 211, 252, 0.24)';

    // Subtle glass grid & curved panel separators
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    for (const x of [318, 706]) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, 234);
      ctx.stroke();
    }

    // --- LEFT PANEL: COASTAL RADAR & VECTOR COMPASS ---
    const lx = 160;
    const ly = 132;
    for (const r of [28, 54, 80]) {
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.strokeStyle = r === 80 ? primary : soft;
      ctx.lineWidth = r === 80 ? 2 : 1.2;
      ctx.stroke();
    }
    // Radar sweep cone
    const sweepGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 80);
    sweepGrad.addColorStop(0, soft);
    sweepGrad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.arc(lx, ly, 78, -Math.PI * 0.72, -Math.PI * 0.35);
    ctx.closePath();
    ctx.fillStyle = sweepGrad;
    ctx.fill();
    // Radar sweep needle & friendly aircraft chevron
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.cos(-Math.PI * 0.35) * 78, ly + Math.sin(-Math.PI * 0.35) * 78);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 10);
    ctx.lineTo(lx - 7, ly + 8);
    ctx.lineTo(lx, ly + 4);
    ctx.lineTo(lx + 7, ly + 8);
    ctx.closePath();
    ctx.fill();
    // Subtle radar blips
    ctx.fillStyle = secondary;
    for (const [bx, by] of [
      [lx + 34, ly - 26],
      [lx - 42, ly - 18],
      [lx + 18, ly + 36],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- CENTER PANEL: CURVED SYNTHETIC VISION ARTIFICIAL HORIZON & FLIGHT TAPES ---
    const cx = 512;
    const cy = 128;
    // Soft sky/ground artificial horizon oval
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(356, 30, 312, 196, 26);
    ctx.clip();

    const skyG = ctx.createLinearGradient(0, 30, 0, cy);
    skyG.addColorStop(0, style === 'stealth' ? '#05221B' : '#0A2548');
    skyG.addColorStop(1, style === 'stealth' ? '#0C3B2E' : '#134678');
    ctx.fillStyle = skyG;
    ctx.fillRect(356, 30, 312, cy - 30);

    const gndG = ctx.createLinearGradient(0, cy, 0, 226);
    gndG.addColorStop(0, '#0B172A');
    gndG.addColorStop(1, '#040812');
    ctx.fillStyle = gndG;
    ctx.fillRect(356, cy, 312, 226 - cy);

    // Horizon line & crisp pitch ladder bars
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(372, cy);
    ctx.lineTo(652, cy);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    for (const dy of [-54, -27, 27, 54]) {
      const w = Math.abs(dy) === 27 ? 56 : 36;
      ctx.beginPath();
      ctx.moveTo(cx - w, cy + dy);
      ctx.lineTo(cx - 14, cy + dy);
      ctx.moveTo(cx + 14, cy + dy);
      ctx.lineTo(cx + w, cy + dy);
      ctx.stroke();
    }

    // Center curved flight path vector symbol
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx - 10, cy);
    ctx.moveTo(cx + 10, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy - 18);
    ctx.stroke();

    // Left Speed & Right Altitude curved graduated tapes
    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const ty = 48 + i * 20;
      const tick = i % 2 === 0 ? 14 : 8;
      ctx.beginPath();
      ctx.moveTo(368, ty);
      ctx.lineTo(368 + tick, ty);
      ctx.moveTo(656, ty);
      ctx.lineTo(656 - tick, ty);
      ctx.stroke();
    }
    ctx.restore();

    // Rounded glass bezel highlight around center PFD
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(356, 30, 312, 196, 26);
    ctx.stroke();

    // --- RIGHT PANEL: TWIN VTOL TURBINE ARCS & ENERGY CELL TELEMETRY ---
    const rx = 864;
    const ry = 132;
    for (const [ox, label, fillFrac] of [
      [-64, 'L-THRUST', 0.82],
      [64, 'R-THRUST', 0.82],
    ] as const) {
      const gx = rx + ox;
      // Track arc
      ctx.beginPath();
      ctx.arc(gx, ry, 46, Math.PI * 0.78, Math.PI * 2.22);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Active luminous arc
      const sweepEnd = Math.PI * 0.78 + Math.PI * 1.44 * fillFrac;
      ctx.beginPath();
      ctx.arc(gx, ry, 46, Math.PI * 0.78, sweepEnd);
      ctx.strokeStyle = ox < 0 ? primary : secondary;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('94%', gx, ry + 5);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '600 10px sans-serif';
      ctx.fillText(label, gx, ry + 26);
    }

    // Bottom horizontal sleek energy/boost ribbon bar across right panel
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath();
    ctx.roundRect(746, 206, 236, 12, 6);
    ctx.fill();
    const barG = ctx.createLinearGradient(746, 0, 982, 0);
    barG.addColorStop(0, primary);
    barG.addColorStop(1, secondary);
    ctx.fillStyle = barG;
    ctx.beginPath();
    ctx.roundRect(746, 206, 198, 12, 6);
    ctx.fill();

    // Top-bar subtle ambient glass reflection sheen across entire curved OLED
    const sheen = ctx.createLinearGradient(0, 0, 0, 72);
    sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a delicate etched holographic HUD combiner reticle texture for the curved glass arch.
 */
function createHudGlassTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    // Soft luminous glass edge tint
    const edgeG = ctx.createRadialGradient(256, 140, 40, 256, 140, 240);
    edgeG.addColorStop(0, 'rgba(255,255,255,0.02)');
    edgeG.addColorStop(0.75, 'rgba(125,211,252,0.07)');
    edgeG.addColorStop(1, 'rgba(186,230,253,0.22)');
    ctx.fillStyle = edgeG;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;

    // Delicate curved lateral bracket arcs
    ctx.beginPath();
    ctx.arc(256, 134, 108, Math.PI * 0.82, Math.PI * 1.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 134, 108, -Math.PI * 0.18, Math.PI * 0.18);
    ctx.stroke();

    // Subtle top heading tick arc
    ctx.lineWidth = 1.5;
    for (let i = -4; i <= 4; i++) {
      const tx = 256 + i * 26;
      const len = i === 0 ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(tx, 34);
      ctx.lineTo(tx, 34 + len);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a streamlined, curved, realistic aerospace cockpit interior (zero boxy cubes!):
 * - Sculpted horseshoe curved Alcantara/leather glare-shield brow with recessed LED mood strip
 * - Curved wrap-around panoramic OLED glass avionics screen with crisp procedural instrumentation
 * - Sleek sweeping curved side sills & brushed titanium/carbon trim rails
 * - Contoured bolstered executive/fighter seats (visible through canopy in chase & garage)
 * - Ergonomic curved flight yoke (luxury) or sculpted HOTAS fighter stick (sport/stealth)
 * - Frameless curved holographic HUD combiner arch & ultra-slim swept peripheral canopy arches
 */
export function buildStreamlinedCockpit(opts: {
  style: CockpitStyle;
  interiorMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  dashGlowMat: THREE.MeshStandardMaterial;
  scale?: number;
}): StreamlinedCockpitRig {
  const {style, interiorMat, trimMat, accentMat, dashGlowMat, scale = 1.0} = opts;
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

  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const isStealth = style === 'stealth';
  const isLuxury = style === 'luxury';

  // Soft matte Alcantara / stitched dark carbon glare-shield material
  const alcantaraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(isStealth ? '#0B1018' : isLuxury ? '#141B28' : '#101622'),
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  // Anisotropic brushed satin titanium / champagne-silver trim accents
  const brushedMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(isStealth ? '#334155' : isLuxury ? '#CBD5E1' : '#94A3B8'),
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    }),
  );

  // Recessed ambient LED mood-lighting strip (gives a warm, pleasant, futuristic cabin vibe!)
  const defaultAmbientHex = isStealth ? '#10B981' : isLuxury ? '#38BDF8' : '#60A5FA';
  const ambientLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(defaultAmbientHex),
      emissive: new THREE.Color(defaultAmbientHex),
      emissiveIntensity: 1.55,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  // Curved Panoramic OLED Avionics Screen material with procedural instrumentation
  const avionicsTex = createPanoramicAvionicsTexture(style);
  textures.push(avionicsTex);
  const oledScreenMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: avionicsTex,
      emissiveMap: avionicsTex,
      emissive: new THREE.Color('#FFFFFF'),
      emissiveIntensity: 0.92,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    }),
  );

  // 1. SMOOTH CONTOURED COCKPIT FLOOR & SWEPT WRAP-AROUND SIDE BOLSTERS
  const floorShape = new THREE.Shape();
  floorShape.moveTo(-0.56, -0.78);
  floorShape.quadraticCurveTo(0, -0.96, 0.56, -0.78);
  floorShape.quadraticCurveTo(0.64, 0, 0.54, 0.72);
  floorShape.quadraticCurveTo(0, 0.84, -0.54, 0.72);
  floorShape.quadraticCurveTo(-0.64, 0, -0.56, -0.78);
  const floorGeo = trackGeo(
    new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  floorGeo.rotateX(Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, alcantaraMat);
  floorMesh.position.set(0, -0.14, 0.0);
  group.add(floorMesh);

  // Swept curved center console bridge (flowing smoothly from dash back between the seats)
  const consoleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, -0.44),
    new THREE.Vector3(0, -0.05, -0.18),
    new THREE.Vector3(0, -0.08, 0.16),
    new THREE.Vector3(0, -0.06, 0.52),
  ]);
  const consoleGeo = trackGeo(new THREE.TubeGeometry(consoleCurve, 20, 0.085, 12, false));
  consoleGeo.scale(1.15, 0.65, 1.0);
  const consoleMesh = new THREE.Mesh(consoleGeo, trimMat);
  group.add(consoleMesh);

  // 2. STREAMLINED HORSESHOE WRAP-AROUND DASHBOARD & SCULPTED GLARE-SHIELD BROW (ZERO BOXES!)
  // Sweeping curved lower dashboard deck (organic wing-arc curving toward the doors)
  const dashDeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.07, 0.18),
    new THREE.Vector3(-0.56, 0.08, -0.26),
    new THREE.Vector3(-0.34, 0.08, -0.56),
    new THREE.Vector3(0, 0.09, -0.66),
    new THREE.Vector3(0.34, 0.08, -0.56),
    new THREE.Vector3(0.56, 0.08, -0.26),
    new THREE.Vector3(0.62, 0.07, 0.18),
  ]);
  const dashDeckGeo = trackGeo(new THREE.TubeGeometry(dashDeckCurve, 36, 0.125, 14, false));
  dashDeckGeo.scale(1.0, 0.72, 1.0);
  const dashDeckMesh = new THREE.Mesh(dashDeckGeo, interiorMat);
  group.add(dashDeckMesh);

  // Sleek sculpted glare-shield visor brow arching gracefully over the panoramic OLED display
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, 0.15, -0.18),
    new THREE.Vector3(-0.46, 0.21, -0.46),
    new THREE.Vector3(-0.22, 0.245, -0.62),
    new THREE.Vector3(0, 0.255, -0.67),
    new THREE.Vector3(0.22, 0.245, -0.62),
    new THREE.Vector3(0.46, 0.21, -0.46),
    new THREE.Vector3(0.58, 0.15, -0.18),
  ]);
  const browGeo = trackGeo(new THREE.TubeGeometry(browCurve, 36, 0.056, 14, false));
  browGeo.scale(1.0, 0.54, 1.0);
  const browMesh = new THREE.Mesh(browGeo, alcantaraMat);
  group.add(browMesh);

  // Satin brushed-titanium nose-edge trim hugging the leading contour of the glare-shield
  const trimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.142, -0.16),
    new THREE.Vector3(-0.44, 0.20, -0.43),
    new THREE.Vector3(-0.21, 0.232, -0.585),
    new THREE.Vector3(0, 0.242, -0.635),
    new THREE.Vector3(0.21, 0.232, -0.585),
    new THREE.Vector3(0.44, 0.20, -0.43),
    new THREE.Vector3(0.56, 0.142, -0.16),
  ]);
  const browTrimGeo = trackGeo(new THREE.TubeGeometry(trimCurve, 36, 0.011, 10, false));
  const browTrim = new THREE.Mesh(browTrimGeo, brushedMetalMat);
  group.add(browTrim);

  // Soft ambient LED cabin accent ribbon tucked neatly under the glare-shield lip
  const ledCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.55, 0.132, -0.15),
    new THREE.Vector3(-0.42, 0.188, -0.41),
    new THREE.Vector3(-0.2, 0.22, -0.565),
    new THREE.Vector3(0, 0.228, -0.61),
    new THREE.Vector3(0.2, 0.22, -0.565),
    new THREE.Vector3(0.42, 0.188, -0.41),
    new THREE.Vector3(0.55, 0.132, -0.15),
  ]);
  const ledGeo = trackGeo(new THREE.TubeGeometry(ledCurve, 36, 0.0065, 8, false));
  const cockpitDashGlow = new THREE.Mesh(ledGeo, ambientLedMat);
  group.add(cockpitDashGlow);

  // 3. CURVED PANORAMIC WRAP-AROUND OLED AVIONICS DISPLAY (Cylindrical concave arc facing the pilot!)
  // Cylinder arc centered behind the pilot so the inner concave surface wraps smoothly across the pilot's view
  const arcRadius = 0.62;
  const arcAngle = Math.PI * 0.66;
  const oledGeo = trackGeo(
    new THREE.CylinderGeometry(
      arcRadius,
      arcRadius,
      0.165,
      36,
      1,
      true,
      Math.PI - arcAngle * 0.5,
      arcAngle,
    ),
  );
  // Flip UV horizontally so left MFD stays on left when viewed from inside the cylinder
  const uvAttr = oledGeo.attributes.uv;
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setX(i, 1 - uvAttr.getX(i));
  }
  uvAttr.needsUpdate = true;

  const oledMesh = new THREE.Mesh(oledGeo, oledScreenMat);
  oledMesh.position.set(0, 0.152, 0.055);
  oledMesh.rotation.x = -0.14;
  group.add(oledMesh);

  // Sleek dark curved glass bezel backing immediately behind the OLED arc
  const bezelGeo = trackGeo(
    new THREE.CylinderGeometry(
      arcRadius + 0.008,
      arcRadius + 0.008,
      0.185,
      36,
      1,
      true,
      Math.PI - (arcAngle + 0.04) * 0.5,
      arcAngle + 0.04,
    ),
  );
  const bezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x050a14,
      roughness: 0.22,
      metalness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.set(0, 0.152, 0.055);
  bezelMesh.rotation.x = -0.14;
  group.add(bezelMesh);

  // 4. FRAMELESS CURVED HOLOGRAPHIC HUD COMBINER ARCH (Only visible in Cockpit Camera for crystal eye-candy)
  const hudTex = createHudGlassTexture(defaultAmbientHex);
  textures.push(hudTex);
  const hudMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: hudTex,
      color: new THREE.Color(defaultAmbientHex),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const hudShape = new THREE.Shape();
  hudShape.moveTo(-0.17, 0);
  hudShape.lineTo(-0.17, 0.09);
  hudShape.quadraticCurveTo(-0.17, 0.165, -0.09, 0.178);
  hudShape.quadraticCurveTo(0, 0.192, 0.09, 0.178);
  hudShape.quadraticCurveTo(0.17, 0.165, 0.17, 0.09);
  hudShape.lineTo(0.17, 0);
  hudShape.closePath();

  const hudGeo = trackGeo(new THREE.ShapeGeometry(hudShape, 20));
  // Normalize shape UVs to [0..1]
  const posAttr = hudGeo.attributes.position;
  const hUv = hudGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    hUv.setXY(i, (posAttr.getX(i) + 0.17) / 0.34, posAttr.getY(i) / 0.192);
  }
  hUv.needsUpdate = true;

  const hudCombiner = new THREE.Mesh(hudGeo, hudMat);
  hudCombiner.position.set(0, 0.255, -0.58);
  hudCombiner.rotation.x = -0.26;
  hudCombiner.visible = false;
  group.add(hudCombiner);

  // Sleek low-profile metallic HUD projector cradle at base of glass (replaces boxy posts!)
  const cradleGeo = trackGeo(new THREE.CapsuleGeometry(0.014, 0.16, 6, 12));
  cradleGeo.rotateZ(Math.PI / 2);
  const hudCradle = new THREE.Mesh(cradleGeo, brushedMetalMat);
  hudCradle.position.set(0, 0.26, -0.575);
  group.add(hudCradle);

  // 5. ULTRA-SLIM SWEPT CANOPY PERIPHERAL RAILS (Frames the sky organically in cockpit mode without obstructing!)
  const canopyRailsGroup = new THREE.Group();
  for (const side of [-1, 1] as const) {
    // Swept aerodynamic A-pillar curve tucked cleanly along the outer left & right screen edges
    const pillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, 0.16, -0.44),
      new THREE.Vector3(side * 0.62, 0.42, -0.24),
      new THREE.Vector3(side * 0.54, 0.62, 0.08),
      new THREE.Vector3(side * 0.36, 0.68, 0.38),
    ]);
    const pillarGeo = trackGeo(new THREE.TubeGeometry(pillarCurve, 22, 0.017, 10, false));
    const pillar = new THREE.Mesh(pillarGeo, alcantaraMat);
    canopyRailsGroup.add(pillar);

    // Subtle interior silver/accent hairline piping running along the inner edge of the A-pillar
    const accentPipeGeo = trackGeo(new THREE.TubeGeometry(pillarCurve, 22, 0.005, 8, false));
    const accentPipe = new THREE.Mesh(accentPipeGeo, brushedMetalMat);
    accentPipe.position.set(-side * 0.012, -0.006, 0.005);
    canopyRailsGroup.add(accentPipe);
  }
  canopyRailsGroup.visible = false;
  group.add(canopyRailsGroup);

  // 6. ERGONOMIC SCULPTED FLIGHT YOKE (Luxury) OR FIGHTER HOTAS STICK (Sport / Stealth)
  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 0.0, -0.24);
  if (isLuxury) {
    // Sleek futuristic butterfly carbon-fiber flight yoke on a sculpted tilted column
    const colGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 0.24, 12));
    const col = new THREE.Mesh(colGeo, brushedMetalMat);
    col.position.set(0, 0.08, -0.08);
    col.rotation.x = 0.55;
    stickPivot.add(col);

    // Center hub cap with brushed silver ring
    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.032, 18)),
      alcantaraMat,
    );
    hub.rotation.x = Math.PI / 2 - 0.18;
    hub.position.set(0, 0.13, 0.0);
    stickPivot.add(hub);

    const hubRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.046, 0.006, 8, 22)),
      brushedMetalMat,
    );
    hubRing.position.set(0, 0.132, 0.014);
    hubRing.rotation.x = -0.18;
    stickPivot.add(hubRing);

    // Sculpted left & right curved ergonomic butterfly yoke horns
    for (const side of [-1, 1] as const) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, 0.125, 0.0),
        new THREE.Vector3(side * 0.135, 0.095, 0.015),
        new THREE.Vector3(side * 0.165, 0.145, 0.02),
        new THREE.Vector3(side * 0.145, 0.205, 0.01),
      ]);
      const hornGeo = trackGeo(new THREE.TubeGeometry(hornCurve, 18, 0.017, 10, false));
      const horn = new THREE.Mesh(hornGeo, alcantaraMat);
      stickPivot.add(horn);

      // Subtle glowing thumb-wheel accent on yoke handle
      const thumbAccent = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 10)),
        ambientLedMat,
      );
      thumbAccent.rotation.z = Math.PI / 2;
      thumbAccent.position.set(side * 0.148, 0.175, 0.016);
      stickPivot.add(thumbAccent);
    }
  } else {
    // Sleek contoured HOTAS fighter stick with ergonomic wrist rest & glowing fire/boost trigger collar
    const bootGeo = trackGeo(new THREE.ConeGeometry(0.052, 0.075, 14));
    const boot = new THREE.Mesh(bootGeo, alcantaraMat);
    boot.position.set(0, 0.03, 0);
    stickPivot.add(boot);

    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0, 0.14, 0.015),
      new THREE.Vector3(0, 0.23, -0.012),
    ]);
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(shaftCurve, 14, 0.019, 10, false)),
      brushedMetalMat,
    );
    stickPivot.add(shaft);

    const grip = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.022, 0.085, 6, 12)),
      alcantaraMat,
    );
    grip.position.set(0, 0.21, -0.005);
    grip.rotation.x = 0.18;
    stickPivot.add(grip);

    const hatSwitch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.016, 0.005, 8, 16)),
      accentMat,
    );
    hatSwitch.rotation.x = Math.PI / 2;
    hatSwitch.position.set(0, 0.268, -0.014);
    stickPivot.add(hatSwitch);
  }
  group.add(stickPivot);

  // 7. CONTOURED BOLSTERED RACING / EXECUTIVE BUCKET SEATS (Curved shells, visible from outside & garage!)
  const seatBackShape = new THREE.Shape();
  seatBackShape.moveTo(-0.17, 0);
  seatBackShape.quadraticCurveTo(-0.2, 0.22, -0.15, 0.44);
  seatBackShape.quadraticCurveTo(0, 0.54, 0.15, 0.44);
  seatBackShape.quadraticCurveTo(0.2, 0.22, 0.17, 0);
  seatBackShape.closePath();
  const seatBackGeo = trackGeo(
    new THREE.ExtrudeGeometry(seatBackShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 14,
    }),
  );
  const seatCushionGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 0.18, 6, 12));
  seatCushionGeo.scale(1.22, 0.42, 1.0);
  const headrestGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.06, 6, 12));
  headrestGeo.rotateZ(Math.PI / 2);

  for (const sx of [-0.27, 0.27]) {
    const cushion = new THREE.Mesh(seatCushionGeo, interiorMat);
    cushion.position.set(sx, -0.04, 0.28);
    group.add(cushion);

    const backrest = new THREE.Mesh(seatBackGeo, interiorMat);
    backrest.position.set(sx, -0.04, 0.46);
    backrest.rotation.x = -0.24;
    group.add(backrest);

    const head = new THREE.Mesh(headrestGeo, alcantaraMat);
    head.position.set(sx, 0.44, 0.56);
    group.add(head);
  }

  // 8. PILOT EYE-LEVEL CAMERA ANCHOR — positioned for a panoramic skyline vista + sculpted curved OLED dash below
  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(0, 0.435, -0.06);
  group.add(cockpitAnchor);

  const setCockpitView = (active: boolean) => {
    hudCombiner.visible = active;
    canopyRailsGroup.visible = active;
  };

  const setAccentColor = (hex: string) => {
    const col = new THREE.Color(hex);
    ambientLedMat.color.copy(col);
    ambientLedMat.emissive.copy(col);
    hudMat.color.copy(col);
    dashGlowMat.color.copy(col);
    dashGlowMat.emissive.copy(col);
  };

  const updateStick = (dt: number, stickX: number, stickY: number) => {
    const k = Math.min(1, dt * 11);
    stickPivot.rotation.z = THREE.MathUtils.lerp(stickPivot.rotation.z, -stickX * 0.34, k);
    stickPivot.rotation.x = THREE.MathUtils.lerp(stickPivot.rotation.x, stickY * 0.26, k);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group,
    cockpitAnchor,
    cockpitDashGlow,
    stickPivot,
    hudCombiner,
    setCockpitView,
    setAccentColor,
    updateStick,
    dispose,
  };
}
