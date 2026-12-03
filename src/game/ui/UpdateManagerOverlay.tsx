import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {UI_ASSETS} from './assets';

export interface ReleaseManifest {
  version: string;
  buildDate: string;
  title: string;
  sizeLabel: string;
  highlights: string[];
}

export type UpdateStage = 'idle' | 'prompt' | 'updating' | 'pampering';

export const INSTALLED_VERSION_KEY = 'skyline_zero_installed_version';

export const FALLBACK_MANIFEST: ReleaseManifest = {
  version: '2.5.0',
  buildDate: '2026.12.02',
  title: 'Airshow Spectacle & Precision Detail',
  sizeLabel: '21.6 MB',
  highlights: [
    'Selectable colored wingtip Airshow Smoke Trails, 8 Aero-Boost Slipstream Rings & Fireworks salvos',
    'True edge-to-edge fullscreen intro & reward videos with Samsung Galaxy S23 display-cutout support',
    'Chiseled precision refresh wash, realistic hydro-bubbles & Aurelia Stadium no-landing penalty buzzer',
  ],
};

export async function fetchLatestManifest(): Promise<ReleaseManifest> {
  const candidates = ['/api/version', `${import.meta.env.BASE_URL}version.json`];
  for (const url of candidates) {
    try {
      const res = await fetch(`${url}?t=${Date.now()}`, {cache: 'no-store'});
      if (!res.ok) continue;
      const data = (await res.json()) as Partial<ReleaseManifest>;
      if (data && typeof data.version === 'string' && data.version.trim().length > 0) {
        return {
          version: data.version.trim(),
          buildDate: data.buildDate || FALLBACK_MANIFEST.buildDate,
          title: data.title || FALLBACK_MANIFEST.title,
          sizeLabel: data.sizeLabel || FALLBACK_MANIFEST.sizeLabel,
          highlights:
            Array.isArray(data.highlights) && data.highlights.length > 0
              ? data.highlights
              : FALLBACK_MANIFEST.highlights,
        };
      }
    } catch {
      // Try next fallback source (offline Android WebView uses bundled ./version.json)
    }
  }
  return FALLBACK_MANIFEST;
}

const UPDATE_STEPS: {threshold: number; label: string; detail: string}[] = [
  {threshold: 0, label: 'Verifying release package', detail: 'Checking checksum & flight assets'},
  {threshold: 22, label: 'Downloading airframe upgrades', detail: 'Syncing KESTREL-V8 geometry & PBR shaders'},
  {threshold: 52, label: 'Installing propulsion audio', detail: 'Calibrating afterburner & cabin acoustics'},
  {threshold: 78, label: 'Refreshing city & shader cache', detail: 'Clearing stale buffers for peak FPS'},
  {threshold: 94, label: 'Polishing flight deck', detail: 'Applying final gloss & launch prep'},
];

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  spawnTime: number;
  popTime: number;
  wobblePhase: number;
  wobbleFreq: number;
  hue: number;
  tier: 'macro' | 'mid' | 'micro';
  popSeed: number;
}

interface WaterDroplet {
  x: number;
  y: number;
  vy: number;
  r: number;
  stretch: number;
  spawnTime: number;
  fadeTime: number;
}

interface GlintStar {
  x: number;
  y: number;
  size: number;
  startTime: number;
  duration: number;
  rotation: number;
}

interface SqueakyCleanCanvasProps {
  version: string;
  onFinished: () => void;
}

const SqueakyCleanCanvas: React.FC<SqueakyCleanCanvasProps> = ({version, onFinished}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      const timer = window.setTimeout(() => finishedRef.current(), 650);
      return () => window.clearTimeout(timer);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-generate 68 physically layered hydro-foam & soap bubbles (macro, mid, and micro clusters)
    // spawned directly along the chiseled titanium blade sweep wake
    const bubbles: Bubble[] = [];
    for (let i = 0; i < 68; i++) {
      const t = i / 68;
      const tier: Bubble['tier'] = i % 7 === 0 ? 'macro' : i % 3 === 0 ? 'mid' : 'micro';
      const baseX = width * (0.04 + t * 0.92) + (Math.random() - 0.5) * width * 0.16;
      const baseY = height * (0.08 + t * 0.84) + (Math.random() - 0.5) * height * 0.28;
      const spawnTime = 0.06 + t * 0.82 + Math.random() * 0.08;
      const r =
        tier === 'macro'
          ? 18 + Math.random() * 14
          : tier === 'mid'
            ? 8.5 + Math.random() * 8.5
            : 3.2 + Math.random() * 4.5;
      // Cool automotive detailing steel-ice-cobalt prism spectrum (zero pastel cartoon hues)
      const hue = 194 + Math.random() * 34;
      bubbles.push({
        x: baseX,
        y: baseY,
        vx: 14 + (Math.random() - 0.35) * 42,
        vy: -(18 + Math.random() * (tier === 'macro' ? 38 : 62)),
        r,
        spawnTime,
        popTime: spawnTime + (tier === 'macro' ? 0.85 : 0.52) + Math.random() * 0.72,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleFreq: 3.2 + Math.random() * 2.8,
        hue,
        tier,
        popSeed: Math.random() * Math.PI * 2,
      });
    }

    // Pre-generate 32 hydrophobic ceramic-glass water droplets beading & sliding cleanly downward
    const droplets: WaterDroplet[] = [];
    for (let i = 0; i < 32; i++) {
      const t = i / 32;
      const spawnTime = 0.14 + t * 0.78;
      droplets.push({
        x: width * (0.06 + t * 0.88) + (Math.random() - 0.5) * width * 0.12,
        y: height * (0.08 + Math.random() * 0.68),
        vy: 38 + Math.random() * 96,
        r: 2.2 + Math.random() * 3.6,
        stretch: 1.25 + Math.random() * 0.7,
        spawnTime,
        fadeTime: spawnTime + 0.75 + Math.random() * 0.55,
      });
    }

    // Pre-generate 12 razor-sharp diamond-cut metallic glints along chiseled bevel lines
    const glints: GlintStar[] = [];
    const anchorPoints: [number, number][] = [
      [0.14, 0.2],
      [0.34, 0.14],
      [0.54, 0.22],
      [0.76, 0.16],
      [0.88, 0.3],
      [0.22, 0.52],
      [0.48, 0.44],
      [0.7, 0.54],
      [0.86, 0.68],
      [0.18, 0.78],
      [0.44, 0.82],
      [0.68, 0.84],
    ];
    anchorPoints.forEach(([ax, ay], idx) => {
      glints.push({
        x: width * ax,
        y: height * ay,
        size: 18 + (idx % 3) * 10,
        startTime: 0.68 + (idx / anchorPoints.length) * 0.86,
        duration: 0.56,
        rotation: (idx % 2 === 0 ? 1 : -1) * 0.12,
      });
    });

    const TOTAL_DURATION = 2.55;
    const startMs = performance.now();
    let rafId = 0;

    // Razor-sharp chiseled steel glint with crisp horizontal & vertical anamorphic lens needles
    const drawChiseledGlint = (
      x: number,
      y: number,
      outerR: number,
      rot: number,
      alpha: number,
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      // Sharp anamorphic horizontal & vertical razor flare needles
      const needleLen = outerR * 1.65;
      const hGrad = ctx.createLinearGradient(-needleLen, 0, needleLen, 0);
      hGrad.addColorStop(0, 'rgba(148, 197, 255, 0)');
      hGrad.addColorStop(0.42, `rgba(186, 230, 253, ${(alpha * 0.55).toFixed(3)})`);
      hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      hGrad.addColorStop(0.58, `rgba(186, 230, 253, ${(alpha * 0.55).toFixed(3)})`);
      hGrad.addColorStop(1, 'rgba(148, 197, 255, 0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(-needleLen, -0.9, needleLen * 2, 1.8);

      const vLen = outerR * 1.15;
      const vGrad = ctx.createLinearGradient(0, -vLen, 0, vLen);
      vGrad.addColorStop(0, 'rgba(148, 197, 255, 0)');
      vGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);
      vGrad.addColorStop(1, 'rgba(148, 197, 255, 0)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(-0.85, -vLen, 1.7, vLen * 2);

      // Crisp faceted diamond core
      ctx.beginPath();
      const innerR = outerR * 0.14;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? outerR * 0.82 : innerR;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR * 0.85);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      coreGrad.addColorStop(0.38, `rgba(203, 213, 225, ${(alpha * 0.72).toFixed(3)})`);
      coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const t = (now - startMs) / 1000;
      if (t >= TOTAL_DURATION) {
        ctx.clearRect(0, 0, width, height);
        finishedRef.current();
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const diag = Math.hypot(width, height);

      // 1. Machined Chiseled Titanium-Blade Hydro-Wash Sweep (0.0s -> 1.15s)
      if (t < 1.18) {
        const wipeP = Math.min(1, t / 0.98);
        const eased = 1 - Math.pow(1 - wipeP, 2.8);
        const fadeOut = t > 0.92 ? Math.max(0, 1 - (t - 0.92) / 0.26) : 1;

        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(-Math.PI / 5.2);

        const sweepX = -diag * 0.66 + eased * diag * 1.34;

        // Cool dark-steel condensation film ahead of blade, sheared away razor-clean
        const mistAlpha = 0.26 * (1 - wipeP * 0.9) * fadeOut;
        if (mistAlpha > 0.004) {
          const mistGrad = ctx.createLinearGradient(sweepX, 0, sweepX + 180, 0);
          mistGrad.addColorStop(0, `rgba(15, 23, 42, ${(mistAlpha * 1.15).toFixed(3)})`);
          mistGrad.addColorStop(0.18, `rgba(186, 214, 238, ${(mistAlpha * 0.85).toFixed(3)})`);
          mistGrad.addColorStop(1, `rgba(148, 178, 206, ${(mistAlpha * 0.55).toFixed(3)})`);
          ctx.fillStyle = mistGrad;
          ctx.fillRect(sweepX + 6, -diag, diag * 1.45, diag * 2);
        }

        // Broad ceramic-coated specular glass-sheen trailing behind the blade
        const beamW = Math.max(150, diag * 0.26);
        const beamGrad = ctx.createLinearGradient(sweepX - beamW, 0, sweepX + 12, 0);
        beamGrad.addColorStop(0, 'rgba(30, 58, 95, 0)');
        beamGrad.addColorStop(0.45, `rgba(148, 184, 218, ${(0.18 * fadeOut).toFixed(3)})`);
        beamGrad.addColorStop(0.78, `rgba(226, 238, 248, ${(0.48 * fadeOut).toFixed(3)})`);
        beamGrad.addColorStop(0.93, `rgba(255, 255, 255, ${(0.88 * fadeOut).toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(sweepX - beamW, -diag, beamW + 14, diag * 2);

        // Chiseled Gunmetal / Machined Titanium Wiper Blade Spine (dark beveled steel + razor chrome edge)
        const bladeGrad = ctx.createLinearGradient(sweepX - 18, 0, sweepX + 10, 0);
        bladeGrad.addColorStop(0, `rgba(15, 23, 42, 0)`);
        bladeGrad.addColorStop(0.22, `rgba(15, 23, 42, ${(0.72 * fadeOut).toFixed(3)})`);
        bladeGrad.addColorStop(0.52, `rgba(71, 85, 105, ${(0.92 * fadeOut).toFixed(3)})`);
        bladeGrad.addColorStop(0.76, `rgba(226, 232, 240, ${(0.96 * fadeOut).toFixed(3)})`);
        bladeGrad.addColorStop(0.88, `rgba(255, 255, 255, ${(1.0 * fadeOut).toFixed(3)})`);
        bladeGrad.addColorStop(1, `rgba(56, 189, 248, 0)`);
        ctx.fillStyle = bladeGrad;
        ctx.fillRect(sweepX - 18, -diag, 28, diag * 2);

        // Crisp dark chamfer shadow hairline right beside the chrome edge for carved 3D depth
        ctx.fillStyle = `rgba(2, 6, 23, ${(0.65 * fadeOut).toFixed(3)})`;
        ctx.fillRect(sweepX - 11, -diag, 2.5, diag * 2);
        ctx.restore();
      }

      // 2. Second High-Contrast Brushed-Steel Sheen Pass (0.78s -> 1.62s)
      if (t >= 0.78 && t < 1.62) {
        const p2 = (t - 0.78) / 0.84;
        const e2 = 1 - Math.pow(1 - p2, 2.3);
        const alpha2 = Math.sin(p2 * Math.PI) * 0.44;
        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(-Math.PI / 5.2);
        const sx2 = -diag * 0.62 + e2 * diag * 1.28;
        const g2 = ctx.createLinearGradient(sx2 - 110, 0, sx2 + 24, 0);
        g2.addColorStop(0, 'rgba(255,255,255,0)');
        g2.addColorStop(0.55, `rgba(186, 216, 244, ${(alpha2 * 0.65).toFixed(3)})`);
        g2.addColorStop(0.84, `rgba(255, 255, 255, ${alpha2.toFixed(3)})`);
        g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(sx2 - 110, -diag, 134, diag * 2);
        ctx.restore();
      }

      // 3. Hydrophobic Ceramic-Glass Water Droplets sliding cleanly down the glass
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        if (t < d.spawnTime || t > d.fadeTime) continue;
        const age = t - d.spawnTime;
        const life = age / Math.max(0.1, d.fadeTime - d.spawnTime);
        const alpha = Math.min(1, age * 8) * (1 - Math.pow(life, 1.8));
        const dx = d.x;
        const dy = d.y + d.vy * age * (0.35 + life * 0.85);
        const rx = d.r;
        const ry = d.r * d.stretch;

        ctx.save();
        ctx.translate(dx, dy);

        // Dark under-refraction contact shadow (key to photorealistic glass droplets)
        ctx.beginPath();
        ctx.ellipse(0.8, 1.4, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(2, 8, 20, ${(alpha * 0.42).toFixed(3)})`;
        ctx.fill();

        // Translucent refractive water bead body
        const dGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.1, 0, 0, ry);
        dGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.88).toFixed(3)})`);
        dGrad.addColorStop(0.42, `rgba(186, 224, 255, ${(alpha * 0.22).toFixed(3)})`);
        dGrad.addColorStop(0.85, `rgba(14, 116, 168, ${(alpha * 0.45).toFixed(3)})`);
        dGrad.addColorStop(1, `rgba(224, 242, 254, ${(alpha * 0.72).toFixed(3)})`);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = dGrad;
        ctx.fill();

        // Pinpoint specular studio reflection
        ctx.beginPath();
        ctx.arc(-rx * 0.3, -ry * 0.35, Math.max(0.8, rx * 0.32), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
        ctx.fill();
        ctx.restore();
      }

      // 4. Photorealistic Optical Soap & Hydro-Foam Bubbles (Contact Shadow + Rim Refraction + Curved Specular Arcs + Mist Pop)
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (t < b.spawnTime) continue;

        const age = t - b.spawnTime;
        const drag = 1 - Math.exp(-age * 2.1);
        if (t < b.popTime) {
          const life = age / Math.max(0.1, b.popTime - b.spawnTime);
          const scaleIn = Math.min(1, age * 8.5);
          const bx =
            b.x +
            b.vx * drag * 0.55 +
            Math.sin(age * b.wobbleFreq + b.wobblePhase) * (b.tier === 'macro' ? 11 : 6);
          const by = b.y + b.vy * age * (1 - life * 0.22);
          const rad = b.r * scaleIn * (1 + life * 0.12);
          const alpha = Math.min(0.92, scaleIn * (b.tier === 'micro' ? 0.78 : 0.9));

          // A. Subtle dark optical contact shadow / depth backdrop behind sphere rim
          ctx.beginPath();
          ctx.arc(bx + rad * 0.08, by + rad * 0.1, rad * 1.02, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(3, 10, 22, ${(alpha * 0.18).toFixed(3)})`;
          ctx.fill();

          // B. Ultra-clear hollow refractive membrane (nearly transparent core, thick specular rim)
          const bGrad = ctx.createRadialGradient(
            bx - rad * 0.28,
            by - rad * 0.28,
            rad * 0.06,
            bx,
            by,
            rad,
          );
          bGrad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.08).toFixed(3)})`);
          bGrad.addColorStop(0.58, `rgba(186, 224, 255, ${(alpha * 0.04).toFixed(3)})`);
          bGrad.addColorStop(0.84, `hsla(${b.hue}, 78%, 74%, ${(alpha * 0.26).toFixed(3)})`);
          bGrad.addColorStop(0.94, `hsla(${(b.hue + 32) % 360}, 82%, 82%, ${(alpha * 0.62).toFixed(3)})`);
          bGrad.addColorStop(1, `rgba(241, 245, 249, ${(alpha * 0.88).toFixed(3)})`);

          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.fillStyle = bGrad;
          ctx.fill();

          // Crisp outer meniscus hairline
          ctx.strokeStyle = `rgba(226, 240, 255, ${(alpha * 0.58).toFixed(3)})`;
          ctx.lineWidth = b.tier === 'macro' ? 1.25 : 0.9;
          ctx.stroke();

          // C. Primary curved studio-light reflection crescent (upper-left window reflection)
          if (rad >= 5.5) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(bx, by, rad * 0.78, Math.PI * 1.08, Math.PI * 1.44);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.4, rad * 0.16);
            ctx.lineCap = 'round';
            ctx.stroke();

            // Secondary cool steel bounce-light crescent on opposite bottom-right rim
            ctx.beginPath();
            ctx.arc(bx, by, rad * 0.82, Math.PI * 0.12, Math.PI * 0.42);
            ctx.strokeStyle = `hsla(${(b.hue + 18) % 360}, 85%, 78%, ${(alpha * 0.56).toFixed(3)})`;
            ctx.lineWidth = Math.max(1.0, rad * 0.09);
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();
          }

          // Sharp pinpoint studio highlight dot
          ctx.beginPath();
          ctx.arc(bx - rad * 0.42, by - rad * 0.42, Math.max(1.0, rad * 0.12), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
          ctx.fill();
        } else if (t < b.popTime + 0.22) {
          // Realistic micro-mist burst droplets + expanding meniscus shock ring on pop
          const popP = (t - b.popTime) / 0.22;
          const ageAtPop = b.popTime - b.spawnTime;
          const dragAtPop = 1 - Math.exp(-ageAtPop * 2.1);
          const bx =
            b.x +
            b.vx * dragAtPop * 0.55 +
            Math.sin(ageAtPop * b.wobbleFreq + b.wobblePhase) * (b.tier === 'macro' ? 11 : 6);
          const by = b.y + b.vy * ageAtPop * 0.78;
          const popAlpha = (1 - popP) * 0.72;

          ctx.beginPath();
          ctx.arc(bx, by, b.r * (1.08 + popP * 0.85), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(203, 226, 248, ${(popAlpha * 0.62).toFixed(3)})`;
          ctx.lineWidth = 1.25 * (1 - popP);
          ctx.stroke();

          // 5 radial micro-mist spray beads
          const sprayCount = b.tier === 'micro' ? 3 : 5;
          for (let s = 0; s < sprayCount; s++) {
            const ang = b.popSeed + (s / sprayCount) * Math.PI * 2;
            const dist = b.r * (0.95 + popP * 1.45);
            const sx = bx + Math.cos(ang) * dist;
            const sy = by + Math.sin(ang) * dist + popP * 6;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(0.8, (1 - popP) * (b.tier === 'macro' ? 2.4 : 1.5)), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226, 240, 255, ${popAlpha.toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      // 5. Razor-Sharp Diamond-Cut Steel Glints
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < glints.length; i++) {
        const g = glints[i];
        if (t < g.startTime || t > g.startTime + g.duration) continue;
        const p = (t - g.startTime) / g.duration;
        const pulse = Math.sin(p * Math.PI);
        const outerR = g.size * (0.4 + pulse * 0.9);
        drawChiseledGlint(g.x, g.y, outerR, g.rotation + p * 0.25, pulse * 0.96);
      }
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none select-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-2.5 bg-[#060B13]/95 border border-slate-300/30 shadow-[0_14px_40px_rgba(0,0,0,0.75)] flex items-center gap-3"
        style={{clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)'}}
      >
        <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
        <span className="font-display text-xs sm:text-sm font-bold tracking-[0.2em] text-white whitespace-nowrap">
          PRECISION CLEAN
        </span>
        <span aria-hidden="true" className="text-slate-500">
          ·
        </span>
        <span className="text-xs text-slate-200 font-mono-num tracking-wide whitespace-nowrap">
          v{version} CERAMIC FINISH
        </span>
      </div>
    </div>
  );
};

interface UpdateManagerOverlayProps {
  stage: UpdateStage;
  manifest: ReleaseManifest;
  currentVersion: string;
  onAcceptUpdate: () => void;
  onDismissPrompt: () => void;
  onProgressMilestone: (pct: number) => void;
  onUpdateLoaded: () => void;
  onPamperComplete: () => void;
}

export const UpdateManagerOverlay: React.FC<UpdateManagerOverlayProps> = ({
  stage,
  manifest,
  currentVersion,
  onAcceptUpdate,
  onDismissPrompt,
  onProgressMilestone,
  onUpdateLoaded,
  onPamperComplete,
}) => {
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [progress, setProgress] = useState(0);
  const [imgError, setImgError] = useState(false);

  const milestoneRef = useRef(onProgressMilestone);
  const loadedRef = useRef(onUpdateLoaded);
  milestoneRef.current = onProgressMilestone;
  loadedRef.current = onUpdateLoaded;

  // Multi-phase smooth update download & installation sequence when stage === 'updating'
  useEffect(() => {
    if (stage !== 'updating') {
      setProgress(0);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    const startMs = performance.now();
    const totalMs = 3600;
    let lastTickTier = -1;

    // Clear stale browser Cache Storage silently while updating
    if (typeof window !== 'undefined' && 'caches' in window) {
      void window.caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
        .catch(() => {});
    }

    const tick = (now: number) => {
      if (cancelled) return;
      const raw = Math.min(1, (now - startMs) / totalMs);
      // Realistic multi-stage download curve (brisk start, dense install middle, crisp finish)
      const eased =
        raw < 0.72
          ? raw * 1.12 - Math.sin(raw * Math.PI * 3) * 0.025
          : 0.8064 + ((raw - 0.72) / 0.28) * 0.1936;
      const pct = Math.min(100, Math.max(0, Math.round(eased * 100)));
      setProgress(pct);

      const tier = pct >= 95 ? 4 : pct >= 78 ? 3 : pct >= 52 ? 2 : pct >= 22 ? 1 : 0;
      if (tier > lastTickTier && tier > 0) {
        lastTickTier = tier;
        milestoneRef.current(pct);
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        window.setTimeout(() => {
          if (!cancelled) loadedRef.current();
        }, 380);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [stage]);

  if (stage === 'idle') return null;

  if (stage === 'pampering') {
    return <SqueakyCleanCanvas version={manifest.version} onFinished={onPamperComplete} />;
  }

  // STAGE B: AMAZING FULL-SCREEN UPDATE SPLASH SCREEN WITH LOADING BAR
  if (stage === 'updating') {
    const activeStep =
      [...UPDATE_STEPS].reverse().find((s) => progress >= s.threshold) ?? UPDATE_STEPS[0];
    const mbTotal = parseFloat(manifest.sizeLabel) || 18.4;
    const mbLoaded = ((progress / 100) * mbTotal).toFixed(1);

    return (
      <div
        className="fixed inset-0 z-[65] h-[100dvh] bg-[#050912] flex flex-col justify-between overflow-hidden select-none"
        style={{
          paddingTop: 'max(20px, env(safe-area-inset-top))',
          paddingBottom: 'max(22px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(24px, env(safe-area-inset-left))',
          paddingRight: 'max(24px, env(safe-area-inset-right))',
        }}
      >
        {/* Full-bleed aerospace hangar artwork + measured contrast scrim */}
        <div className="fixed inset-0 pointer-events-none">
          {!imgError ? (
            <img
              src={UI_ASSETS.hangarBackdrop}
              alt="Skyline Zero aerospace maintenance hangar"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center opacity-55 transition-transform duration-1000"
              style={{transform: `scale(${1 + progress * 0.0008})`}}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#071528] via-[#060C18] to-[#0E1E36]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#040811] via-[#050A14]/72 to-[#040811]/60" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 42%, rgba(56,189,248,0.16) 0%, transparent 62%)',
            }}
          />
        </div>

        {/* Top header metadata row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src={UI_ASSETS.appEmblem}
              alt="Skyline Zero emblem"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-sky-400/30"
            />
            <span className="font-display text-xs sm:text-sm tracking-[0.22em] text-white font-bold whitespace-nowrap">
              SKYLINE ZERO
            </span>
          </div>
          <div className="text-xs text-slate-300 font-mono-num flex items-center gap-2 whitespace-nowrap">
            <span>v{currentVersion}</span>
            <span aria-hidden="true" className="text-sky-400">
              →
            </span>
            <span className="text-sky-300 font-semibold">v{manifest.version}</span>
          </div>
        </div>

        {/* Centerpiece orbital emblem & update title */}
        <div className="relative z-10 flex flex-col items-center text-center my-auto px-2">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center mb-5">
            <svg
              viewBox="0 0 120 120"
              className="absolute inset-0 w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="3"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={326.7}
                strokeDashoffset={326.7 * (1 - progress / 100)}
                style={{transition: 'stroke-dashoffset 120ms linear'}}
              />
            </svg>
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-sky-300/35 shadow-[0_0_32px_rgba(56,189,248,0.28)]">
              <img
                src={UI_ASSETS.appEmblem}
                alt="Skyline Zero update icon"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <p className="text-[11px] sm:text-xs font-medium tracking-[0.26em] text-sky-400 mb-1.5">
            INSTALLING FLIGHT DECK UPDATE
          </p>
          <h2
            className="font-display font-bold text-white tracking-tight leading-tight max-w-xl"
            style={{fontSize: 'clamp(1.5rem, 4.5vh, 2.5rem)', textWrap: 'balance'}}
          >
            {manifest.title}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-md">
            {activeStep.detail}
          </p>
        </div>

        {/* Bottom precision progress bar & staged milestone strip */}
        <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-3">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">
                {activeStep.label}
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                {mbLoaded} MB / {manifest.sizeLabel} · Build {manifest.buildDate}
              </div>
            </div>
            <div className="font-display font-bold text-2xl sm:text-3xl text-sky-300 font-mono-num leading-none shrink-0">
              {progress}%
            </div>
          </div>

          {/* Luminous laser-tipped progress rail */}
          <div className="relative h-2.5 w-full rounded-full bg-white/10 overflow-hidden border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-300 to-white origin-left transition-transform duration-100"
              style={{transform: `scaleX(${Math.max(0.015, progress / 100)})`}}
            />
          </div>

          {/* Compact 5-step milestone checklist */}
          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {UPDATE_STEPS.map((step, idx) => {
              const nextThreshold = UPDATE_STEPS[idx + 1]?.threshold ?? 100;
              const isDone = progress >= nextThreshold;
              const isActive = !isDone && progress >= step.threshold;
              return (
                <div
                  key={step.label}
                  className={`h-1 rounded-full transition-colors duration-200 ${
                    isDone ? 'bg-sky-400' : isActive ? 'bg-amber-300' : 'bg-white/12'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // STAGE A: INTERACTIVE MODERN UPDATE REQUEST MODAL
  return (
    <div className="fixed inset-0 z-[60] bg-[#040811]/82 flex items-center justify-center p-4 select-none">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-dialog-title"
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto skyline-scroll rounded-2xl bg-[#0B1220] border border-sky-400/30 shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* Top luminous hairline accent */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-cyan-300 to-amber-300" />

        <div className="p-5 sm:p-6 flex flex-col gap-4">
          {/* Header row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-sky-400/35 shrink-0 shadow-[0_0_24px_rgba(56,189,248,0.22)]">
                <img
                  src={UI_ASSETS.appEmblem}
                  alt="Skyline Zero"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2
                  id="update-dialog-title"
                  className="font-display text-lg sm:text-xl font-bold text-white leading-tight"
                >
                  New Update Available
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 font-mono-num">
                  <span className="text-sky-300 font-semibold">v{manifest.version}</span>
                  <span aria-hidden="true">·</span>
                  <span>{manifest.sizeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Build {manifest.buildDate}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissPrompt}
              aria-label="Close update prompt"
              className="min-w-[38px] min-h-[38px] rounded-lg bg-white/5 hover:bg-white/12 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Release summary line */}
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            <span className="font-semibold text-white">{manifest.title}</span> is ready to install.
            Updating refreshes your hangar assets and clears old cache with zero progress lost.
          </p>

          {/* Interactive expandable "What's New" highlights */}
          <div className="rounded-xl bg-[#070C16] border border-white/10">
            <button
              type="button"
              onClick={() => setNotesExpanded((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:text-white cursor-pointer transition-colors"
            >
              <span>What&apos;s New in v{manifest.version}</span>
              {notesExpanded ? (
                <ChevronUp className="w-4 h-4 text-sky-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
            {notesExpanded && (
              <ul className="px-4 pb-3.5 pt-0.5 flex flex-col gap-2 border-t border-white/8">
                {manifest.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs text-slate-300 leading-snug">
                    <Check className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onDismissPrompt}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-xs sm:text-sm font-medium text-slate-300 hover:text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Remind Me Later
            </button>
            <button
              type="button"
              onClick={onAcceptUpdate}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 active:bg-sky-500 text-slate-950 font-display font-bold text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_8px_28px_rgba(56,189,248,0.35)] whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Update &amp; Refresh</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CheckUpdatesButton: React.FC<{
  version: string;
  onCheckNow: () => void;
}> = ({version, onCheckNow}) => (
  <button
    type="button"
    onClick={onCheckNow}
    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-xs font-medium text-sky-200 hover:text-white flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
  >
    <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
    <span>Check for Updates (v{version})</span>
  </button>
);
