import React, {useEffect, useRef, useState} from 'react';

interface BoostWarpOverlayProps {
  isBoosting: boolean;
  speedKmh: number;
  isCockpit: boolean;
}

interface WarpStreak {
  angle: number;
  depth: number; // 0..1 radial progress from center outward
  speed: number;
  length: number;
  width: number;
  hue: 'cyan' | 'white' | 'amber';
}

const STREAK_COUNT = 84;

function createStreaks(): WarpStreak[] {
  const list: WarpStreak[] = [];
  for (let i = 0; i < STREAK_COUNT; i++) {
    const baseAngle = (i / STREAK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const roll = Math.random();
    list.push({
      angle: baseAngle,
      depth: Math.random(),
      speed: 1.55 + Math.random() * 1.45,
      length: 0.14 + Math.random() * 0.24,
      width: 1.0 + Math.random() * 2.1,
      hue: roll < 0.56 ? 'cyan' : roll < 0.86 ? 'white' : 'amber',
    });
  }
  return list;
}

/**
 * Full-screen high-G afterburner warp tunnel overlay.
 * Renders an ignition Mach shockwave ring, 84 radiating motion-stretched warp streaks,
 * peripheral G-force tunnel vignette, and chromatic lens edge refraction at 60 FPS
 * with zero CPU cost when idle (RAF pauses completely once faded out).
 */
export const BoostWarpOverlay: React.FC<BoostWarpOverlayProps> = ({
  isBoosting,
  speedKmh,
  isCockpit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boostingRef = useRef(isBoosting);
  const speedRef = useRef(speedKmh);
  const cockpitRef = useRef(isCockpit);
  const [visible, setVisible] = useState(isBoosting);

  // Sync live props into refs so the RAF loop runs smoothly without re-mounting
  boostingRef.current = isBoosting;
  speedRef.current = speedKmh;
  cockpitRef.current = isCockpit;

  const intensityRef = useRef(0);
  const shockRef = useRef(1); // 0..1 expanding shockwave ring on ignition
  const wasBoostingRef = useRef(false);
  const streaksRef = useRef<WarpStreak[] | null>(null);

  useEffect(() => {
    if (isBoosting) {
      setVisible(true);
      if (!wasBoostingRef.current) {
        shockRef.current = 0;
      }
    }
    wasBoostingRef.current = isBoosting;
  }, [isBoosting]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!streaksRef.current) {
      streaksRef.current = createStreaks();
    }
    const streaks = streaksRef.current;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const active = boostingRef.current;
      const targetIntensity = active ? 1 : 0;
      const lambda = active ? 11.5 : 5.2;
      intensityRef.current +=
        (targetIntensity - intensityRef.current) * (1 - Math.exp(-lambda * dt));

      const intensity = intensityRef.current;
      if (!active && intensity < 0.008) {
        ctx.clearRect(0, 0, width, height);
        setVisible(false);
        return;
      }

      if (shockRef.current < 1) {
        shockRef.current = Math.min(1, shockRef.current + dt * 3.1);
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * (cockpitRef.current ? 0.48 : 0.5);
      const maxR = Math.hypot(cx, cy);
      const speedNorm = Math.min(1.5, Math.max(0.25, speedRef.current / 220));
      const gFactor = intensity * (0.72 + speedNorm * 0.42);

      // 1. Peripheral G-Force Tunnel Vision Vignette (pins focus forward like high-G seat load)
      const vigGrad = ctx.createRadialGradient(cx, cy, maxR * 0.34, cx, cy, maxR * 1.04);
      vigGrad.addColorStop(0, 'rgba(2, 6, 23, 0)');
      vigGrad.addColorStop(0.58, `rgba(2, 8, 26, ${(0.14 * intensity).toFixed(3)})`);
      vigGrad.addColorStop(0.84, `rgba(6, 24, 52, ${(0.42 * intensity).toFixed(3)})`);
      vigGrad.addColorStop(1, `rgba(2, 6, 23, ${(0.72 * intensity).toFixed(3)})`);
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Chromatic Peripheral Lens Split (electric cyan left-edge / hot amber-red right-edge)
      const leftEdge = ctx.createLinearGradient(0, 0, width * 0.2, 0);
      leftEdge.addColorStop(0, `rgba(56, 189, 248, ${(0.28 * intensity).toFixed(3)})`);
      leftEdge.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = leftEdge;
      ctx.fillRect(0, 0, width * 0.2, height);

      const rightEdge = ctx.createLinearGradient(width, 0, width * 0.8, 0);
      rightEdge.addColorStop(0, `rgba(251, 146, 60, ${(0.24 * intensity).toFixed(3)})`);
      rightEdge.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = rightEdge;
      ctx.fillRect(width * 0.8, 0, width * 0.2, height);

      // 3. Expanding Afterburner Ignition Shockwave Ring
      if (shockRef.current < 1 && !prefersReducedMotion) {
        const p = shockRef.current;
        const easeOut = 1 - Math.pow(1 - p, 3);
        const ringR = maxR * (0.14 + easeOut * 1.05);
        const ringAlpha = (1 - p) * (1 - p) * 0.72;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(186, 230, 253, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, (1 - p) * 14);
        ctx.stroke();

        // Secondary trailing warm refractive halo ring
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, ringR * 0.94), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(ringAlpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, (1 - p) * 5);
        ctx.stroke();
        ctx.restore();
      }

      // 4. High-Velocity Radiating Warp Tunnel Streaks
      if (!prefersReducedMotion) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';

        const velocityMul = (1.1 + speedNorm * 0.85) * (0.7 + intensity * 0.65);

        for (let i = 0; i < streaks.length; i++) {
          const s = streaks[i];
          s.depth += dt * s.speed * velocityMul;
          if (s.depth > 1.28) {
            s.depth = 0.04 + Math.random() * 0.14;
            s.angle += (Math.random() - 0.5) * 0.12;
          }

          // Keep central flight sightline crystal clear — streaks ignite beyond 24% radius
          const headNorm = Math.pow(Math.min(1.25, s.depth), 1.45);
          const tailNorm = Math.max(0.22, headNorm - s.length * (0.65 + gFactor * 0.72));
          if (headNorm <= 0.25) continue;

          const r0 = tailNorm * maxR;
          const r1 = headNorm * maxR;
          const cosA = Math.cos(s.angle);
          const sinA = Math.sin(s.angle);

          const x0 = cx + cosA * r0;
          const y0 = cy + sinA * r0;
          const x1 = cx + cosA * r1;
          const y1 = cy + sinA * r1;

          // Fade in gently past sightline ring, bright at edges
          const edgeAlpha =
            Math.min(1, (headNorm - 0.25) * 2.4) *
            Math.max(0, 1 - Math.max(0, headNorm - 1.02) * 4) *
            intensity;
          if (edgeAlpha <= 0.01) continue;

          const grad = ctx.createLinearGradient(x0, y0, x1, y1);
          if (s.hue === 'cyan') {
            grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            grad.addColorStop(0.55, `rgba(56, 189, 248, ${(edgeAlpha * 0.45).toFixed(3)})`);
            grad.addColorStop(1, `rgba(224, 242, 254, ${(edgeAlpha * 0.92).toFixed(3)})`);
          } else if (s.hue === 'amber') {
            grad.addColorStop(0, 'rgba(249, 115, 22, 0)');
            grad.addColorStop(0.6, `rgba(251, 146, 60, ${(edgeAlpha * 0.4).toFixed(3)})`);
            grad.addColorStop(1, `rgba(254, 243, 199, ${(edgeAlpha * 0.85).toFixed(3)})`);
          } else {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            grad.addColorStop(0.65, `rgba(226, 232, 240, ${(edgeAlpha * 0.42).toFixed(3)})`);
            grad.addColorStop(1, `rgba(255, 255, 255, ${(edgeAlpha * 0.95).toFixed(3)})`);
          }

          ctx.strokeStyle = grad;
          ctx.lineWidth = s.width * (0.65 + headNorm * 0.95);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  if (!visible) return null;

  const gLoad = (2.8 + Math.min(3.8, (speedKmh / 240) * 3.4)).toFixed(1);

  return (
    <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
      {isBoosting && (
        <div className="absolute top-[11%] left-1/2 -translate-x-1/2 flex items-center gap-2 font-mono text-[11px] tracking-[0.22em] text-sky-100/95 drop-shadow-[0_1px_6px_rgba(14,165,233,0.9)] tabular-nums">
          <span className="text-amber-300 font-bold">AFTERBURNER</span>
          <span aria-hidden="true" className="text-sky-300/70">
            ·
          </span>
          <span className="font-bold text-white">+{gLoad}G</span>
        </div>
      )}
    </div>
  );
};
