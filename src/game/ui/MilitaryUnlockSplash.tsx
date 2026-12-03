import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ChevronRight, Shield, Volume2, Wrench} from 'lucide-react';

interface MilitaryUnlockSplashProps {
  onInspectCraft: () => void;
  onDismiss: () => void;
}

const GOAL_REWARD_VIDEO_URL = `${import.meta.env.BASE_URL}assets/aistudio/goal_reward_0aebc536.mp4`;

export const MilitaryUnlockSplash: React.FC<MilitaryUnlockSplashProps> = ({
  onInspectCraft,
  onDismiss,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [showClaimBar, setShowClaimBar] = useState(false);
  const [mutedFallback, setMutedFallback] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const finishWith = useCallback((cb: () => void) => {
    setFadingOut((already) => {
      if (already) return true;
      window.setTimeout(() => {
        cb();
      }, 280);
      return true;
    });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.currentTime = 0;
    video.muted = false;

    const tryPlay = async () => {
      try {
        await video.play();
      } catch {
        if (cancelled) return;
        video.muted = true;
        setMutedFallback(true);
        try {
          await video.play();
        } catch {
          if (!cancelled) {
            setVideoError(true);
            setShowClaimBar(true);
            setVideoEnded(true);
          }
        }
      }
    };

    void tryPlay();

    // Ensure the claim CTA appears even if timeupdate is throttled on a slow WebView
    const ctaTimer = window.setTimeout(() => {
      if (!cancelled) setShowClaimBar(true);
    }, 6400);

    return () => {
      cancelled = true;
      window.clearTimeout(ctaTimer);
    };
  }, []);

  const handleUnmute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setMutedFallback(false);
    void video.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!showClaimBar && video.currentTime >= 6.2) {
      setShowClaimBar(true);
    }
  };

  const handleEnded = () => {
    setVideoEnded(true);
    setShowClaimBar(true);
  };

  return (
    <div
      className={`fixed inset-0 z-[60] h-[100dvh] bg-[#04070E] flex items-center justify-center overflow-hidden transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-Bleed Congratulations Military VTOL Reveal Video */}
      {!videoError ? (
        <video
          ref={videoRef}
          src={GOAL_REWARD_VIDEO_URL}
          playsInline
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onError={() => {
            setVideoError(true);
            setVideoEnded(true);
            setShowClaimBar(true);
          }}
          className="w-full h-full landscape:object-cover portrait:object-contain object-center"
        />
      ) : (
        <div className="flex flex-col items-center text-center px-6 max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center mb-3">
            <Shield className="w-7 h-7 text-amber-300" />
          </div>
          <p className="text-xs font-bold tracking-[0.26em] text-amber-300 uppercase">
            Congratulations
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            SPECTRE-X9 PHANTOM UNLOCKED
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-300">
            All 7 classified supply components assembled. Available in Tactical Dark Green or Stealth Matte Black with encrypted VHF TAC-SCANNER comms.
          </p>
        </div>
      )}

      {/* Subtle Top Safe-Area Congratulations Banner */}
      <div
        className="fixed top-0 inset-x-0 z-10 pointer-events-none flex justify-center"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top))',
          paddingLeft: 'max(14px, env(safe-area-inset-left))',
          paddingRight: 'max(14px, env(safe-area-inset-right))',
        }}
      >
        <div className="px-3.5 py-1.5 rounded-lg bg-[#050A14]/82 border border-amber-400/45 flex items-center gap-2 shadow-xl">
          <Shield className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-display text-[11px] sm:text-xs font-bold tracking-[0.16em] text-amber-200 uppercase">
            Congratulations · SPECTRE-X9 Phantom Unlocked
          </span>
        </div>
      </div>

      {/* Bottom Safe-Area Controls: Skip while playing, Claim & Inspect CTA once revealed */}
      <div
        className="fixed bottom-0 inset-x-0 z-10 flex items-end justify-between gap-2 pointer-events-none"
        style={{
          paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
        }}
      >
        {/* Left: Optional Sound Toggle if browser forced muted autoplay */}
        <div className="pointer-events-auto">
          {mutedFallback && !videoEnded && (
            <button
              type="button"
              onClick={handleUnmute}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#090E17]/82 hover:bg-white/15 border border-amber-400/40 text-xs font-medium text-amber-200 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Tap for Sound</span>
            </button>
          )}
        </div>

        {/* Right / Center-Right: Claim & Inspect CTA once revealed, or Skip while playing */}
        <div className="pointer-events-auto flex items-center gap-2 ml-auto">
          {showClaimBar ? (
            <>
              <button
                type="button"
                onClick={() => finishWith(onDismiss)}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#090E17]/85 hover:bg-white/15 border border-white/20 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => finishWith(onInspectCraft)}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-950 font-display font-bold text-xs sm:text-sm tracking-wider flex items-center gap-2 cursor-pointer shadow-xl whitespace-nowrap"
              >
                <Wrench className="w-4 h-4" />
                <span>Inspect SPECTRE-X9 in Garage</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => finishWith(onDismiss)}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#090E17]/78 hover:bg-white/15 border border-white/15 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Skip</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
