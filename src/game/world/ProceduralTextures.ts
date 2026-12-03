import * as THREE from 'three';

export interface ProceduralTexturePack {
  buildingDayMap: THREE.CanvasTexture;
  buildingWarmMap: THREE.CanvasTexture;
  buildingTechMap: THREE.CanvasTexture;
  buildingPodiumMap: THREE.CanvasTexture;
  buildingEmissiveMap: THREE.CanvasTexture;
  cityGroundMap: THREE.CanvasTexture;
  beachSandMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  runwayMap: THREE.CanvasTexture;
  highwayMap: THREE.CanvasTexture;
  garageFloorMap: THREE.CanvasTexture;
  boatWakeMap: THREE.CanvasTexture;
  oceanNormalMap: THREE.CanvasTexture;
  jetskiBannerMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Seamlessly upgrades an instant procedural CanvasTexture in-place with a
 * Gemini-generated offline image from ./textures/<filename>. Because it draws
 * onto the existing CanvasTexture, every mesh/InstancedMesh automatically gets
 * the photorealistic texture without shader recompilation or blank frames.
 */
function hydrateFromOfflineTexture(
  relativeUrl: string,
  canvas: HTMLCanvasElement,
  tex: THREE.CanvasTexture,
  isDisposed: () => boolean,
): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (isDisposed()) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    tex.needsUpdate = true;
  };
  img.onerror = () => {
    // Keep high-detail procedural fallback silently
  };
  img.src = relativeUrl;
}

function createFacadeFallback(
  style: 'azure' | 'warm' | 'tech',
): {canvas: HTMLCanvasElement; emissiveCanvas?: HTMLCanvasElement} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  let eCanvas: HTMLCanvasElement | undefined;
  let eCtx: CanvasRenderingContext2D | null = null;
  if (style === 'azure') {
    eCanvas = document.createElement('canvas');
    eCanvas.width = 512;
    eCanvas.height = 512;
    eCtx = eCanvas.getContext('2d')!;
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, 512, 512);
  }

  const palette =
    style === 'azure'
      ? {
          base: '#d8e8f5',
          spandrel: '#eef6fc',
          glassA: '#3b8ec4',
          glassB: '#2673a8',
          glassBottom: '#1c537d',
          mullion: '#cbd5e1',
          accent: '#38bdf8',
        }
      : style === 'warm'
        ? {
            base: '#ede4d3',
            spandrel: '#f7f1e3',
            glassA: '#4c99a8',
            glassB: '#387e91',
            glassBottom: '#2a5f70',
            mullion: '#b59268',
            accent: '#d4a36a',
          }
        : {
            base: '#cbd5e1',
            spandrel: '#e2e8f0',
            glassA: '#2f659c',
            glassB: '#234c78',
            glassBottom: '#183759',
            mullion: '#94a3b8',
            accent: '#22d3ee',
          };

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 16;
  const cw = 512 / cols;
  const rh = 512 / rows;

  let seed = style === 'azure' ? 4219 : style === 'warm' ? 7811 : 9931;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    // Structural floor slab + subtle highlight lip
    ctx.fillStyle = palette.spandrel;
    ctx.fillRect(0, r * rh, 512, 7);
    ctx.fillStyle = palette.mullion;
    ctx.fillRect(0, r * rh + 6, 512, 2);

    if (style === 'tech' && r % 4 === 0) {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, r * rh + 1, 512, 2);
    }

    for (let c = 0; c < cols; c++) {
      const x = c * cw + 4;
      const y = r * rh + 8;
      const w = cw - 8;
      const h = rh - 10;

      const grad = ctx.createLinearGradient(x, y, x, y + h);
      const tone = rand();
      grad.addColorStop(0, tone > 0.45 ? palette.glassA : palette.glassB);
      grad.addColorStop(0.6, palette.glassB);
      grad.addColorStop(1, palette.glassBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Subtle sky reflection diagonal sheen
      if (tone > 0.35) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x + 2, y + 2, w * 0.45, h * 0.35);
      }

      if (eCtx) {
        const litRoll = rand();
        if (litRoll > 0.54) {
          const warm = rand() > 0.4;
          eCtx.fillStyle = warm ? '#FFE5B4' : '#A8E1FF';
          eCtx.fillRect(x + 2, y + 2, w - 4, h - 4);
        }
      }
    }
  }

  return {canvas, emissiveCanvas: eCanvas};
}

function createCityGroundFallback(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm sunlit stone urban plaza base
  ctx.fillStyle = '#c8d1da';
  ctx.fillRect(0, 0, 512, 512);

  // Landscaped emerald-green courtyard blocks inside city grid
  const drawBlock = (bx: number, by: number, bw: number, bh: number) => {
    ctx.fillStyle = '#dbe2e8';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#5da363';
    ctx.fillRect(bx + 14, by + 14, bw - 28, bh - 28);
    ctx.fillStyle = '#73b876';
    ctx.fillRect(bx + 26, by + 26, bw - 52, bh - 52);
    // Stone walkways crossing plaza
    ctx.fillStyle = '#e5e9ed';
    ctx.fillRect(bx + bw * 0.5 - 6, by + 10, 12, bh - 20);
    ctx.fillRect(bx + 10, by + bh * 0.5 - 6, bw - 20, 12);
  };

  drawBlock(44, 44, 180, 180);
  drawBlock(288, 44, 180, 180);
  drawBlock(44, 288, 180, 180);
  drawBlock(288, 288, 180, 180);

  // Asphalt avenues with lane markings
  ctx.fillStyle = '#36414f';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillRect(0, 238, 512, 36);
  ctx.fillRect(0, 476, 512, 36);
  ctx.fillRect(0, 0, 36, 512);
  ctx.fillRect(238, 0, 36, 512);
  ctx.fillRect(476, 0, 36, 512);

  // Crisp lane dashes & crosswalks
  ctx.fillStyle = '#f8fafc';
  for (let i = 46; i < 470; i += 28) {
    if (i > 224 && i < 284) continue;
    ctx.fillRect(i, 17, 14, 2);
    ctx.fillRect(i, 255, 14, 2);
    ctx.fillRect(17, i, 2, 14);
    ctx.fillRect(255, i, 2, 14);
  }
  return canvas;
}

function createBeachSandFallback(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#ebd9b3');
  grad.addColorStop(0.65, '#f2e2be');
  grad.addColorStop(1, '#d8c398');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sunlit sand wind ripples
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 8; y < 512; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + 4, 340, y - 4, 512, y);
    ctx.stroke();
  }
  return canvas;
}

function createBuildingPodiumCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Architectural limestone / dark granite lobby base with stone cornice & recessed glass arcade
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
  bgGrad.addColorStop(0, '#9aa6b5');
  bgGrad.addColorStop(0.14, '#7d8a99');
  bgGrad.addColorStop(0.85, '#586472');
  bgGrad.addColorStop(1, '#3b444f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Upper cornice trim & mechanical vent louvers
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 16, 512, 6);

  // Mezzanine recessed ribbon windows
  ctx.fillStyle = '#1d3247';
  ctx.fillRect(0, 32, 512, 46);
  for (let x = 8; x < 512; x += 64) {
    // Structural granite column pier
    ctx.fillStyle = '#8b97a6';
    ctx.fillRect(x - 8, 22, 16, 234);
    ctx.fillStyle = '#647180';
    ctx.fillRect(x + 4, 22, 4, 234);

    // Mezzanine reflective glass pane
    const mezGrad = ctx.createLinearGradient(x + 10, 34, x + 52, 76);
    mezGrad.addColorStop(0, '#3e6f96');
    mezGrad.addColorStop(0.5, '#244563');
    mezGrad.addColorStop(1, '#14283b');
    ctx.fillStyle = mezGrad;
    ctx.fillRect(x + 10, 34, 44, 42);

    // Double-height ground-floor lobby glazing with subtle warm interior glow
    const lobGrad = ctx.createLinearGradient(x + 10, 96, x + 10, 238);
    lobGrad.addColorStop(0, '#2a5678');
    lobGrad.addColorStop(0.55, '#19354d');
    lobGrad.addColorStop(0.88, '#2b3d4a');
    lobGrad.addColorStop(1, '#473e30');
    ctx.fillStyle = lobGrad;
    ctx.fillRect(x + 10, 96, 44, 146);

    // Warm lobby interior light reflection near bottom
    ctx.fillStyle = 'rgba(255, 222, 168, 0.22)';
    ctx.fillRect(x + 14, 186, 36, 46);
    // Diagonal glass reflection highlight
    ctx.fillStyle = 'rgba(226, 240, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(x + 12, 98);
    ctx.lineTo(x + 36, 98);
    ctx.lineTo(x + 12, 168);
    ctx.closePath();
    ctx.fill();

    // Aluminum transom bar
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 8, 164, 48, 3);
  }

  // Dark granite plinth at sidewalk level
  ctx.fillStyle = '#333c47';
  ctx.fillRect(0, 238, 512, 18);
  return canvas;
}

function createBoatWakeCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  // Tapered foaming V-wake + turbulent center prop wash
  const centerGrad = ctx.createLinearGradient(0, 0, 0, 512);
  centerGrad.addColorStop(0, 'rgba(248, 252, 255, 0.85)');
  centerGrad.addColorStop(0.35, 'rgba(224, 244, 255, 0.45)');
  centerGrad.addColorStop(1, 'rgba(224, 244, 255, 0.0)');

  // Left & right Kelvin wake arms
  ctx.save();
  ctx.strokeStyle = centerGrad;
  ctx.lineCap = 'round';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(128, 16);
  ctx.quadraticCurveTo(88, 210, 24, 496);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(128, 16);
  ctx.quadraticCurveTo(168, 210, 232, 496);
  ctx.stroke();

  // Inner prop-wash foam trail
  ctx.lineWidth = 34;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(128, 12);
  ctx.lineTo(128, 420);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  let disposed = false;

  // 1. Three Distinct Luxury Skyscraper Facades (Instant Procedural + Gemini Upgrade)
  const azureFacade = createFacadeFallback('azure');
  const warmFacade = createFacadeFallback('warm');
  const techFacade = createFacadeFallback('tech');

  const buildingDayMap = finalizeTexture(azureFacade.canvas, aniso, 1, 2.5, true);
  const buildingWarmMap = finalizeTexture(warmFacade.canvas, aniso, 1, 2.5, true);
  const buildingTechMap = finalizeTexture(techFacade.canvas, aniso, 1, 2.5, true);
  const buildingPodiumMap = finalizeTexture(createBuildingPodiumCanvas(), aniso, 2, 1, true);
  const buildingEmissiveMap = finalizeTexture(azureFacade.emissiveCanvas!, aniso, 1, 2.5, true);

  hydrateFromOfflineTexture('./textures/facade_glass_azure.jpg', azureFacade.canvas, buildingDayMap, () => disposed);
  hydrateFromOfflineTexture('./textures/facade_luxury_warm.jpg', warmFacade.canvas, buildingWarmMap, () => disposed);
  hydrateFromOfflineTexture('./textures/facade_tech_cyber.jpg', techFacade.canvas, buildingTechMap, () => disposed);

  // 2. Coastal City Ground Blocks & Golden Beach Sand (Instant Procedural + Gemini Upgrade)
  const groundCanvas = createCityGroundFallback();
  const cityGroundMap = finalizeTexture(groundCanvas, aniso, 6, 8, true);
  hydrateFromOfflineTexture('./textures/city_ground_blocks.jpg', groundCanvas, cityGroundMap, () => disposed);

  const sandCanvas = createBeachSandFallback();
  const beachSandMap = finalizeTexture(sandCanvas, aniso, 2, 16, true);
  hydrateFromOfflineTexture('./textures/coastal_sand_surf.jpg', sandCanvas, beachSandMap, () => disposed);

  // 3. Rooftop VTOL Helipad Surface Texture
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 512;
  hCanvas.height = 512;
  const hCtx = hCanvas.getContext('2d')!;

  hCtx.fillStyle = '#25303f';
  hCtx.fillRect(0, 0, 512, 512);

  hCtx.strokeStyle = 'rgba(255,255,255,0.08)';
  hCtx.lineWidth = 2;
  for (let i = 64; i < 512; i += 64) {
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i, 512);
    hCtx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(0, i);
    hCtx.lineTo(512, i);
    hCtx.stroke();
  }

  // Outer dashed cyan ring + amber safety perimeter ticks
  hCtx.strokeStyle = '#38BDF8';
  hCtx.lineWidth = 10;
  hCtx.setLineDash([28, 16]);
  hCtx.beginPath();
  hCtx.arc(256, 256, 214, 0, Math.PI * 2);
  hCtx.stroke();

  hCtx.setLineDash([]);
  hCtx.strokeStyle = '#F59E0B';
  hCtx.lineWidth = 6;
  hCtx.beginPath();
  hCtx.arc(256, 256, 178, 0, Math.PI * 2);
  hCtx.stroke();

  hCtx.strokeStyle = '#F8FAFC';
  hCtx.lineWidth = 12;
  hCtx.beginPath();
  hCtx.arc(256, 256, 148, 0, Math.PI * 2);
  hCtx.stroke();

  hCtx.fillStyle = '#F8FAFC';
  hCtx.fillRect(184, 156, 30, 200);
  hCtx.fillRect(298, 156, 30, 200);
  hCtx.fillRect(184, 241, 144, 30);

  const helipadMap = finalizeTexture(hCanvas, aniso, 1, 1, true);

  // 4. Airport Runway Texture (Threshold stripes + centerline)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#262e39';
  rCtx.fillRect(0, 0, 256, 512);

  rCtx.fillStyle = '#E2E8F0';
  rCtx.fillRect(14, 0, 7, 512);
  rCtx.fillRect(235, 0, 7, 512);

  // Runway piano-key markings
  for (let x = 32; x <= 212; x += 24) {
    if (x > 106 && x < 142) continue;
    rCtx.fillRect(x, 12, 12, 42);
  }

  rCtx.fillStyle = '#F8FAFC';
  for (let y = 78; y < 512; y += 64) {
    rCtx.fillRect(123, y, 10, 36);
  }
  const runwayMap = finalizeTexture(rCanvas, aniso, 1, 8, true);

  // 5. Elevated Coastal Highway Texture (Vibrant 4-lane skyway)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wCtx = wCanvas.getContext('2d')!;
  wCtx.fillStyle = '#293240';
  wCtx.fillRect(0, 0, 256, 256);
  // Illuminated skyway curb rails
  wCtx.fillStyle = '#38BDF8';
  wCtx.fillRect(4, 0, 7, 256);
  wCtx.fillRect(245, 0, 7, 256);
  // Crisp double-gold center divider
  wCtx.fillStyle = '#FBBF24';
  wCtx.fillRect(122, 0, 4, 256);
  wCtx.fillRect(130, 0, 4, 256);
  // White dashed lane dividers
  wCtx.fillStyle = 'rgba(248,250,252,0.85)';
  for (let y = 12; y < 256; y += 44) {
    wCtx.fillRect(62, y, 5, 22);
    wCtx.fillRect(189, y, 5, 22);
  }
  const highwayMap = finalizeTexture(wCanvas, aniso, 1, 24, true);

  // 6. Luxury Garage Basalt Floor Grid
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 512;
  gCanvas.height = 512;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#182232';
  gCtx.fillRect(0, 0, 512, 512);
  gCtx.strokeStyle = 'rgba(148,163,184,0.18)';
  gCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }
  // 7. Seamless Multi-Octave Ocean Wave Normal Map (Zero grid / polka-dot artifacts!)
  const createOceanNormalCanvas = (): HTMLCanvasElement => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Tileable multi-directional harmonic wave superposition (integer wave frequencies guarantee seamless wrap)
    const waves: [number, number, number, number][] = [
      [2, 1, 0.42, 0.3],
      [-1, 3, 0.34, 1.4],
      [4, -2, 0.24, 2.7],
      [-3, -4, 0.2, 0.9],
      [6, 3, 0.14, 4.1],
      [-5, 6, 0.11, 2.2],
      [8, -7, 0.08, 5.0],
      [-9, -5, 0.06, 1.8],
    ];
    const tau = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        let dhdx = 0;
        let dhdy = 0;
        for (let w = 0; w < waves.length; w++) {
          const [fx, fy, amp, phase] = waves[w];
          const arg = tau * (fx * u + fy * v) + phase;
          const cArg = Math.cos(arg) * amp;
          dhdx += cArg * fx * 0.22;
          dhdy += cArg * fy * 0.22;
        }
        const nx = -dhdx;
        const ny = -dhdy;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  };
  const oceanNormalMap = finalizeTexture(createOceanNormalCanvas(), aniso, 110, 110, false);

  // 8. Aurelia Bay Jetski GP Start/Finish Arch Banner Texture
  const createJetskiBannerCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#0284C7');
    grad.addColorStop(0.5, '#0F172A');
    grad.addColorStop(1, '#EA580C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    // Checkered race borders on left & right
    const sq = 16;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(col * sq, row * sq, sq, sq);
        ctx.fillRect(512 - (col + 1) * sq, row * sq, sq, sq);
      }
    }
    // Bright accent bars
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(64, 6, 384, 6);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(64, 116, 384, 6);
    // Crisp lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('AURELIA JETSKI GP', 256, 52);
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('START  •  MARKED LAPS  •  FINISH', 256, 90);
    return c;
  };
  const jetskiBannerMap = finalizeTexture(createJetskiBannerCanvas(), aniso, 1, 1, true);
  jetskiBannerMap.wrapS = THREE.ClampToEdgeWrapping;
  jetskiBannerMap.wrapT = THREE.ClampToEdgeWrapping;

  const garageFloorMap = finalizeTexture(gCanvas, aniso, 6, 6, true);
  const boatWakeMap = finalizeTexture(createBoatWakeCanvas(), aniso, 1, 1, true);
  boatWakeMap.wrapS = THREE.ClampToEdgeWrapping;
  boatWakeMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    buildingDayMap,
    buildingWarmMap,
    buildingTechMap,
    buildingPodiumMap,
    buildingEmissiveMap,
    cityGroundMap,
    beachSandMap,
    helipadMap,
    runwayMap,
    highwayMap,
    garageFloorMap,
    boatWakeMap,
    oceanNormalMap,
    jetskiBannerMap,
    dispose: () => {
      disposed = true;
      buildingDayMap.dispose();
      buildingWarmMap.dispose();
      buildingTechMap.dispose();
      buildingPodiumMap.dispose();
      buildingEmissiveMap.dispose();
      cityGroundMap.dispose();
      beachSandMap.dispose();
      helipadMap.dispose();
      runwayMap.dispose();
      highwayMap.dispose();
      garageFloorMap.dispose();
      boatWakeMap.dispose();
      oceanNormalMap.dispose();
      jetskiBannerMap.dispose();
    },
  };
}
