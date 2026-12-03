import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronRight, Maximize2, Volume2} from 'lucide-react';
import {UI_ASSETS} from './assets';

interface SplashScreenProps {
  onEnter: () => void;
  onIntroComplete?: () => void;
}

const STUDIO_INTRO_VIDEO_URL = `${import.meta.env.BASE_URL}assets/aistudio/Hemlani_Digital_Splash_Screen_75018b12.mp4`;

export const SplashScreen: React.FC<SplashScreenProps> = ({onEnter, onIntroComplete}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [introFading, setIntroFading] = useState(false);
  const [mutedFallback, setMutedFallback] = useState(false);
  const [progress, setProgress] = useState(12);
  const [imgError, setImgError] = useState(false);
  const [canRequestFullscreen, setCanRequestFullscreen] = useState(false);
  const introCompleteRef = useRef(onIntroComplete);
  introCompleteRef.current = onIntroComplete;

  useEffect(() => {
    const isNativeAndroid = Boolean(
      (window as unknown as {SkylineAndroid?: {isAndroidNative?: () => boolean}}).SkylineAndroid
        ?.isAndroidNative?.(),
    );
    const updateFs = () => {
      setCanRequestFullscreen(
        !isNativeAndroid &&
          Boolean(document.fullscreenEnabled) &&
          !document.fullscreenElement,
      );
    };
    updateFs();
    document.addEventListener('fullscreenchange', updateFs);
    return () => document.removeEventListener('fullscreenchange', updateFs);
  }, []);

  const handleRequestFullscreen = () => {
    const el = document.documentElement;
    if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    }
  };

  const finishIntro = useCallback(() => {
    setIntroFading((already) => {
      if (already) return true;
      window.setTimeout(() => {
        setIntroDone(true);
        introCompleteRef.current?.();
      }, 420);
      return true;
    });
  }, []);

  // Load progress runs smoothly in background while Hemlani Digital intro plays
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const pct = Math.min(100, Math.round(12 + ((now - start) / 1400) * 88));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Auto-play Hemlani Digital studio intro video (full sound on Android WebView, muted fallback on strict browsers)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || introDone) return;

    let cancelled = false;
    video.currentTime = 0;
    video.muted = false;

    const tryPlay = async () => {
      try {
        await video.play();
      } catch {
        if (cancelled) return;
        // Browser blocked unmuted autoplay before gesture: fall back to muted autoplay cleanly
        video.muted = true;
        setMutedFallback(true);
        try {
          await video.play();
        } catch {
          if (!cancelled) finishIntro();
        }
      }
    };

    void tryPlay();

    // Safety timeout in case a headless/broken codec stalls playback
    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) finishIntro();
    }, 11500);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [introDone, finishIntro]);

  const handleUnmuteIntro = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setMutedFallback(false);
    void video.play().catch(() => {});
  };

  const ready = progress >= 100;

  return (
    <>
      {/* Stage 2 (Underneath): SKYLINE ZERO Hero Title & Enter Hangar Screen */}
      <div
        className="fixed inset-0 z-40 h-[100dvh] flex flex-col justify-between bg-[#070A0F] overflow-y-auto overflow-x-hidden"
        style={{
          paddingTop: 'max(14px, env(safe-area-inset-top))',
          paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(18px, env(safe-area-inset-left))',
          paddingRight: 'max(18px, env(safe-area-inset-right))',
        }}
      >
        {/* Full-bleed hero artwork with measured dark contrast scrim */}
        <div className="fixed inset-0 pointer-events-none">
          {!imgError ? (
            <img
              src={UI_ASSETS.heroKeyArt}
              alt="Skyline Zero luxury electric VTOL aircraft flying above coastal skyline"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center opacity-75"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B1526] via-[#0A101C] to-[#1A263B]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070A0F] via-[#070A0F]/65 to-[#070A0F]/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070A0F]/90 via-[#070A0F]/35 to-transparent" />
        </div>

        {/* Top subtle emblem strip */}
        <div className="relative z-10 shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src={UI_ASSETS.appEmblem}
              alt="Skyline Zero emblem"
              referrerPolicy="no-referrer"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-white/15"
            />
            <span className="font-display text-xs sm:text-sm tracking-[0.22em] text-slate-200 font-semibold whitespace-nowrap">
              SKYLINE ZERO
            </span>
          </div>
          <span className="text-[11px] sm:text-xs text-slate-400 tracking-wide truncate">
            Hemlani Digital · Offline Ready
          </span>
        </div>

        {/* Bottom editorial hero lockup & single primary CTA (stays side-by-side in landscape even at max Screen Zoom) */}
        <div className="relative z-10 shrink-0 mt-auto pt-3 flex flex-col landscape:flex-row sm:flex-row landscape:items-end sm:items-end justify-between gap-4 sm:gap-6">
          <div className="min-w-0 max-w-xl">
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.24em] text-sky-400 mb-1">
              AURELIA COASTAL METROPOLIS
            </p>
            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.02]"
              style={{fontSize: 'clamp(1.75rem, 6.2vh, 3.75rem)', textWrap: 'balance'}}
            >
              SKYLINE ZERO
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-md leading-snug sm:leading-relaxed">
              Own the skies. Build your legacy. Pilot electric VTOL craft across glass towers, rooftop helipads, and open coastal airspace.
            </p>
          </div>

          <div className="flex flex-col items-stretch landscape:items-end sm:items-end gap-2.5 shrink-0 min-w-[200px] sm:min-w-[240px]">
            <div className="w-full landscape:w-52 sm:w-64">
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 mb-1">
                <span>{ready ? 'Flight systems ready' : 'Loading coastal district'}</span>
                <span className="font-mono-num text-slate-200">{progress}%</span>
              </div>
              <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-transform duration-150 origin-left"
                  style={{transform: `scaleX(${progress / 100})`}}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={onEnter}
              className={`min-h-[44px] sm:min-h-[48px] px-6 sm:px-7 py-2.5 sm:py-3 rounded-lg font-display font-semibold text-sm tracking-wider flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                ready
                  ? 'bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-wait'
              }`}
            >
              <span>Enter Hangar</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stage 1 (On Top): Full-Screen Hemlani Digital Studio Intro Video */}
      {!introDone && (
        <div
          className={`fixed inset-0 z-50 w-full h-[100dvh] bg-[#05080F] flex items-center justify-center overflow-hidden transition-opacity duration-400 ${
            introFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <video
            ref={videoRef}
            src={STUDIO_INTRO_VIDEO_URL}
            playsInline
            preload="auto"
            onEnded={finishIntro}
            onError={finishIntro}
            className="w-full h-full landscape:object-cover portrait:object-contain object-center"
          />

          {/* Subtle bottom-right controls (safe-area padded) */}
          <div
            className="fixed bottom-0 right-0 z-10 flex items-center gap-2"
            style={{
              paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
              paddingRight: 'max(16px, env(safe-area-inset-right))',
            }}
          >
            {canRequestFullscreen && (
              <button
                type="button"
                onClick={handleRequestFullscreen}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#090E17]/75 hover:bg-white/15 border border-white/15 text-xs font-medium text-sky-200 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Full Screen</span>
              </button>
            )}

            {mutedFallback && (
              <button
                type="button"
                onClick={handleUnmuteIntro}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-medium text-amber-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Tap for Sound</span>
              </button>
            )}

            <button
              type="button"
              onClick={finishIntro}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#090E17]/75 hover:bg-white/15 border border-white/15 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>Skip</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

