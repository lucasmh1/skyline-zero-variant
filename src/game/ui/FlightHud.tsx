import React, {useRef, useState} from 'react';
import {
  Aperture,
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronRight,
  CloudFog,
  CloudRain,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Map as MapIcon,
  Octagon,
  Pause,
  Radio,
  RefreshCw,
  RotateCcw,
  Shield,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Target,
  VolumeX,
  Wind,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  RADIO_STATIONS,
  SCANNER_CHANNELS,
  type RadioStationInfo,
  type ScannerChannelInfo,
} from '../audio/RadioEngine';
import type {
  AerobaticManeuverType,
  CameraMode,
  FlightControlsInput,
  RadioStationId,
  ScannerChannelId,
  TelemetrySnapshot,
  TimeOfDay,
} from '../types';
import {
  SMOKE_TRAIL_LABELS,
  type SmokeTrailMode,
} from '../world/AirshowSpectacle';
import {BoostWarpOverlay} from './BoostWarpOverlay';
import {TacticalMap} from './TacticalMap';

interface FlightHudProps {
  telemetry: TelemetrySnapshot;
  cameraMode: CameraMode;
  photoMode: boolean;
  timeOfDay: TimeOfDay;
  dynamicTimeCycle: boolean;
  showFps: boolean;
  invertPitch: boolean;
  tiltSteering: boolean;
  invertTiltPitch: boolean;
  tiltNotice: string | null;
  radioStation: RadioStationId;
  radioNowPlaying: {
    station: RadioStationInfo | null;
    trackTitle: string;
    artist: string;
  };
  scannerOnlyRadio: boolean;
  scannerStatus: {
    channel: ScannerChannelInfo | null;
    channelId: ScannerChannelId;
    callsign: string;
    transcript: string;
    isTransmitting: boolean;
  };
  mapExpanded: boolean;
  onToggleMap: () => void;
  onTogglePhotoMode: () => void;
  onRotatePhoto: (dx: number, dy: number) => void;
  onZoomPhoto: (delta: number) => void;
  onSetPhotoFov: (fov: number) => void;
  onChangePhotoTod: (tod: TimeOfDay) => void;
  onCapturePhoto: () => void;
  onOpenPassport: () => void;
  onTriggerDispatch: () => void;
  onDropRescueFlare: () => void;
  onToggleDynamicCycle: () => void;
  onToggleTiltSteering: () => void;
  onRecenterTilt: () => void;
  onToggleInvertTiltPitch: () => void;
  onSelectRadioStation: (station: RadioStationId) => void;
  onCycleRadioStation: () => void;
  onSelectScannerChannel: (ch: ScannerChannelId) => void;
  onCycleScannerChannel: () => void;
  onUpdateInput: (patch: Partial<FlightControlsInput>) => void;
  onTriggerManeuver: (type: AerobaticManeuverType) => void;
  onCycleCamera: () => void;
  onCycleWeather: () => void;
  onToggleLandingAssist: () => void;
  smokeTrailMode: SmokeTrailMode;
  onCycleSmokeTrail: () => void;
  onLaunchFireworks: () => void;
  onActivateGodMode?: () => void;
  onAccessDenied?: () => void;
  onPause: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function normalizeAngleDelta(targetDeg: number, currentDeg: number): number {
  let d = (targetDeg - currentDeg) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

const COMPASS_LABELS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
};

const HeadingTape: React.FC<{
  headingDeg: number;
  waypointBearingDeg: number;
  showWaypoint: boolean;
}> = ({headingDeg, waypointBearingDeg, showWaypoint}) => {
  const pxPerDeg = 2.0;
  const baseTick = Math.floor(headingDeg / 15) * 15;
  const ticks: number[] = [];
  for (let offset = -75; offset <= 75; offset += 15) {
    ticks.push(baseTick + offset);
  }

  const wpDelta = normalizeAngleDelta(waypointBearingDeg, headingDeg);
  const wpClamped = Math.max(-68, Math.min(68, wpDelta));

  return (
    <div className="relative w-[180px] sm:w-[240px] h-7 bg-[#08101C]/78 border border-sky-400/20 rounded-lg overflow-hidden">
      <div className="absolute inset-0">
        {ticks.map((rawDeg) => {
          const normDeg = ((rawDeg % 360) + 360) % 360;
          const delta = rawDeg - headingDeg;
          const leftPct = 50 + (delta * pxPerDeg) / 3;
          if (leftPct < -5 || leftPct > 105) return null;
          const cardinal = COMPASS_LABELS[normDeg];
          const isMajor = normDeg % 45 === 0;
          return (
            <div
              key={rawDeg}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
              style={{left: `${leftPct}%`}}
            >
              <div
                className={
                  isMajor ? 'w-px h-2 bg-sky-400/80' : 'w-px h-1 bg-slate-500/70'
                }
              />
              <span
                className={`mt-0.5 font-mono-num leading-none ${
                  cardinal
                    ? 'text-[9px] font-bold text-slate-100'
                    : 'text-[8px] text-slate-500'
                }`}
              >
                {cardinal ?? normDeg.toString().padStart(3, '0')}
              </span>
            </div>
          );
        })}
      </div>

      {showWaypoint && (
        <div
          className="absolute bottom-0.5 -translate-x-1/2 w-1.5 h-1.5 bg-sky-400 border border-white rotate-45"
          style={{left: `${50 + (wpClamped * pxPerDeg) / 3}%`}}
        />
      )}

      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 flex flex-col items-center justify-end pb-0.5 pointer-events-none">
        <div className="px-1.5 py-0.5 rounded bg-[#060B14] border border-sky-400/60 font-mono-num text-[10px] font-bold text-sky-300 leading-none">
          {headingDeg.toString().padStart(3, '0')}°
        </div>
      </div>
    </div>
  );
};

export const FlightHud: React.FC<FlightHudProps> = ({
  telemetry,
  cameraMode,
  photoMode,
  timeOfDay,
  dynamicTimeCycle,
  showFps,
  invertPitch,
  tiltSteering,
  invertTiltPitch,
  tiltNotice,
  radioStation,
  radioNowPlaying,
  scannerOnlyRadio,
  scannerStatus,
  mapExpanded,
  onToggleMap,
  onTogglePhotoMode,
  onRotatePhoto,
  onZoomPhoto,
  onSetPhotoFov,
  onChangePhotoTod,
  onCapturePhoto,
  onOpenPassport,
  onTriggerDispatch,
  onDropRescueFlare,
  onToggleDynamicCycle,
  onToggleTiltSteering,
  onRecenterTilt,
  onToggleInvertTiltPitch,
  onSelectRadioStation,
  onCycleRadioStation,
  onSelectScannerChannel,
  onCycleScannerChannel,
  onUpdateInput,
  onCycleCamera,
  onCycleWeather,
  onToggleLandingAssist,
  smokeTrailMode,
  onCycleSmokeTrail,
  onLaunchFireworks,
  onTriggerManeuver,
  onActivateGodMode,
  onAccessDenied,
  onPause,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({x: 0, y: 0});

  const throttleRef = useRef<HTMLDivElement | null>(null);
  const throttlePointerId = useRef<number | null>(null);
  const [throttleVal, setThrottleVal] = useState(0);

  const [boostHeld, setBoostHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [vtolDir, setVtolDir] = useState<-1 | 0 | 1>(0);

  // Futuristic slide-out drawers (Systems drawer top-right, Radio drawer bottom-center)
  const [sysDrawerOpen, setSysDrawerOpen] = useState(false);
  const [radioDrawerOpen, setRadioDrawerOpen] = useState(false);

  // Photo Mode Studio local UI state
  const photoDragRef = useRef<{id: number; x: number; y: number} | null>(null);
  const [photoFov, setPhotoFov] = useState(50);
  const [photoHudHidden, setPhotoHudHidden] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    const nx = dx / maxR;
    const ny = dy / maxR;
    const dead = 0.08;
    const fx = Math.abs(nx) < dead ? 0 : nx;
    const fy = Math.abs(ny) < dead ? 0 : ny;

    setJoyKnob({x: dx, y: dy});
    onUpdateInput({stickX: fx, stickY: fy});
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoyKnob({x: 0, y: 0});
    onUpdateInput({stickX: 0, stickY: 0});
  };

  const updateThrottleFromEvent = (clientY: number) => {
    const el = throttleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    const clamped = Math.max(0, Math.min(1, ratio));
    setThrottleVal(clamped);
    onUpdateInput({throttle: clamped});
  };

  const handleThrottleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    throttlePointerId.current = e.pointerId;
    updateThrottleFromEvent(e.clientY);
  };

  const handleThrottleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (throttlePointerId.current !== e.pointerId) return;
    updateThrottleFromEvent(e.clientY);
  };

  const handleThrottleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (throttlePointerId.current !== e.pointerId) return;
    throttlePointerId.current = null;
  };

  const cameraLabel =
    cameraMode === 'chase' ? 'Chase' : cameraMode === 'cockpit' ? 'Cockpit' : 'Cinematic';

  const weatherLabel =
    telemetry.activeWeather === 'clear'
      ? 'Clear'
      : telemetry.activeWeather === 'light_rain'
        ? 'Rain'
        : 'Fog';

  const WeatherIcon =
    telemetry.activeWeather === 'clear'
      ? Sun
      : telemetry.activeWeather === 'light_rain'
        ? CloudRain
        : CloudFog;

  const wpX = Math.max(6, Math.min(94, telemetry.waypointScreenX * 100));
  const wpY = Math.max(14, Math.min(82, telemetry.waypointScreenY * 100));
  const dispX = Math.max(6, Math.min(94, telemetry.dispatchScreenX * 100));
  const dispY = Math.max(14, Math.min(82, telemetry.dispatchScreenY * 100));

  const vsSign = telemetry.verticalSpeedMs > 0.2 ? '+' : '';
  const vsFormatted = `${vsSign}${telemetry.verticalSpeedMs.toFixed(1)}`;
  const activeStation = radioNowPlaying.station;

  // Dedicated 360-Degree Photo & Drone Replay Studio Overlay
  if (photoMode) {
    return (
      <div
        className="fixed inset-0 z-30 select-none overflow-hidden cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input')) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          photoDragRef.current = {id: e.pointerId, x: e.clientX, y: e.clientY};
        }}
        onPointerMove={(e) => {
          if (!photoDragRef.current || photoDragRef.current.id !== e.pointerId) return;
          const dx = e.clientX - photoDragRef.current.x;
          const dy = e.clientY - photoDragRef.current.y;
          photoDragRef.current.x = e.clientX;
          photoDragRef.current.y = e.clientY;
          onRotatePhoto(dx, dy);
        }}
        onPointerUp={(e) => {
          if (photoDragRef.current?.id === e.pointerId) photoDragRef.current = null;
        }}
        onPointerCancel={() => {
          photoDragRef.current = null;
        }}
        onWheel={(e) => {
          onZoomPhoto(e.deltaY);
        }}
      >
        {/* Crisp Shutter Flash */}
        {shutterFlash && (
          <div className="fixed inset-0 z-50 bg-white/85 pointer-events-none transition-opacity" />
        )}

        {/* Viewfinder Rule-of-Thirds Guides */}
        {!photoHudHidden && (
          <div className="pointer-events-none fixed inset-6 border border-white/15 rounded-xl">
            <div className="absolute left-1/3 inset-y-0 w-px bg-white/8" />
            <div className="absolute left-2/3 inset-y-0 w-px bg-white/8" />
            <div className="absolute top-1/3 inset-x-0 h-px bg-white/8" />
            <div className="absolute top-2/3 inset-x-0 h-px bg-white/8" />
          </div>
        )}

        {/* Top Photo Mode Bar */}
        <div
          className="absolute top-3 inset-x-0 flex items-center justify-between gap-2 px-4"
          style={{
            paddingLeft: 'max(14px, env(safe-area-inset-left))',
            paddingRight: 'max(14px, env(safe-area-inset-right))',
          }}
        >
          {!photoHudHidden ? (
            <div className="bg-[#070E1B]/90 border border-sky-400/35 rounded-xl px-3.5 py-2 flex items-center gap-2.5 text-xs text-slate-100">
              <Aperture className="w-4 h-4 text-sky-400" />
              <span className="font-display font-bold tracking-wider">PHOTO &amp; DRONE MODE</span>
              <span className="hidden sm:inline text-slate-400">· Drag to Orbit · Scroll to Zoom</span>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPhotoHudHidden((v) => !v)}
              className="min-h-[40px] px-3 rounded-xl bg-[#070E1B]/90 hover:bg-[#0E1C34] border border-white/15 text-xs font-semibold text-slate-100 flex items-center gap-1.5 cursor-pointer"
            >
              {photoHudHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{photoHudHidden ? 'Show UI' : 'Clean Frame'}</span>
            </button>
            <button
              type="button"
              onClick={onTogglePhotoMode}
              className="min-h-[40px] px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Resume</span>
            </button>
          </div>
        </div>

        {/* Bottom Studio Controls Bar */}
        {!photoHudHidden && (
          <div
            className="absolute bottom-4 inset-x-0 flex justify-center px-3"
            style={{paddingBottom: 'max(4px, env(safe-area-inset-bottom))'}}
          >
            <div className="bg-[#070E1B]/92 border border-sky-400/30 rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 shadow-2xl max-w-full">
              {/* Time-of-Day Live Lighting Switcher */}
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                {(['dawn', 'day', 'sunset', 'night'] as TimeOfDay[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChangePhotoTod(t)}
                    className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                      timeOfDay === t
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* FOV Slider */}
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="font-mono-num text-[11px] text-sky-300">FOV {photoFov}°</span>
                <input
                  type="range"
                  min={28}
                  max={82}
                  value={photoFov}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPhotoFov(v);
                    onSetPhotoFov(v);
                  }}
                  className="w-24 accent-sky-400 cursor-pointer"
                />
              </label>

              {/* Zoom Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onZoomPhoto(-140)}
                  aria-label="Zoom In"
                  className="min-w-[36px] min-h-[36px] rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoomPhoto(140)}
                  aria-label="Zoom Out"
                  className="min-w-[36px] min-h-[36px] rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
              </div>

              {/* Capture Clean PNG Screenshot */}
              <button
                type="button"
                onClick={() => {
                  setShutterFlash(true);
                  window.setTimeout(() => setShutterFlash(false), 180);
                  onCapturePhoto();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>SNAP PNG</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* HIGH-G AFTERBURNER WARP TUNNEL, SHOCKWAVE & SEAT-PINNING VIGNETTE */}
      <BoostWarpOverlay
        isBoosting={telemetry.isBoosting}
        speedKmh={telemetry.speedKmh}
        isCockpit={cameraMode === 'cockpit'}
      />

      {/* COCKPIT WINDSHIELD RAIN DROPLETS & STREAKS OVERLAY */}
      {cameraMode === 'cockpit' && telemetry.activeWeather === 'light_rain' && (
        <div
          className="fixed inset-0 pointer-events-none opacity-65"
          style={{
            backgroundImage:
              'radial-gradient(2px 6px at 14% 22%, rgba(224,242,254,0.6), transparent), radial-gradient(2px 8px at 29% 46%, rgba(186,230,253,0.55), transparent), radial-gradient(3px 9px at 43% 18%, rgba(224,242,254,0.5), transparent), radial-gradient(2px 7px at 66% 32%, rgba(186,230,253,0.55), transparent), radial-gradient(2px 10px at 81% 25%, rgba(224,242,254,0.6), transparent), radial-gradient(3px 8px at 22% 74%, rgba(186,230,253,0.45), transparent), radial-gradient(2px 9px at 74% 68%, rgba(224,242,254,0.5), transparent), radial-gradient(2px 6px at 89% 54%, rgba(186,230,253,0.5), transparent)',
          }}
        />
      )}
      {/* FLIGHT HORIZON & PITCH LADDER */}
      {cameraMode === 'cockpit' ? (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-80 h-44 overflow-hidden opacity-85">
            <div
              className="absolute inset-0 flex flex-col items-center justify-center transition-transform duration-75"
              style={{
                transform: `rotate(${-telemetry.rollDeg}deg) translateY(${telemetry.pitchDeg * 2.1}px)`,
              }}
            >
              <div className="flex items-center gap-12 mb-6">
                <div className="w-7 h-px rounded-full bg-sky-200/50" />
                <span className="font-mono-num text-[9px] text-sky-200/70">+10</span>
                <div className="w-7 h-px rounded-full bg-sky-200/50" />
              </div>
              <div className="flex items-center gap-10">
                <div className="w-14 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-sky-300/80 to-sky-300" />
                <div className="w-14 h-[1.5px] rounded-full bg-gradient-to-l from-transparent via-sky-300/80 to-sky-300" />
              </div>
              <div className="flex items-center gap-12 mt-6">
                <div className="w-7 h-px rounded-full bg-sky-200/50" />
                <span className="font-mono-num text-[9px] text-sky-200/70">-10</span>
                <div className="w-7 h-px rounded-full bg-sky-200/50" />
              </div>
            </div>
            {/* Streamlined Aerospace Flight Path Vector (circular ring + gull wings, zero boxy diamond) */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                <div className="w-4 h-[1.5px] rounded-full bg-white/85 mr-0.5" />
                <div className="relative w-3.5 h-3.5 rounded-full border-[1.5px] border-white/90 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-sky-300" />
                  <div className="absolute -top-2 w-[1.5px] h-1.5 rounded-full bg-white/85" />
                </div>
                <div className="w-4 h-[1.5px] rounded-full bg-white/85 ml-0.5" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        cameraMode === 'chase' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-25">
            <div
              className="relative w-36 h-20 transition-transform duration-75"
              style={{transform: `rotate(${-telemetry.rollDeg * 0.45}deg)`}}
            >
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-px bg-sky-300" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-px bg-sky-300" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border border-white/80" />
            </div>
          </div>
        )
      )}

      {/* 3D PROJECTED AR WAYPOINT MARKER */}
      {telemetry.missionActive && telemetry.waypointTotal > 0 && telemetry.waypointVisible && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
          style={{left: `${wpX}%`, top: `${wpY}%`}}
        >
          <div
            className={`w-6 h-6 border-2 rotate-45 flex items-center justify-center ${
              telemetry.missionType === 'obstacle_challenge'
                ? 'border-amber-400 bg-amber-500/20'
                : 'border-sky-400 bg-sky-500/15'
            }`}
          >
            <div className="w-1.5 h-1.5 bg-white" />
          </div>
          <span
            className={`mt-1 px-1.5 py-0.5 rounded bg-[#070C16]/85 border font-mono-num text-[10px] font-semibold whitespace-nowrap ${
              telemetry.missionType === 'obstacle_challenge'
                ? 'border-amber-400/50 text-amber-300'
                : 'border-sky-400/45 text-sky-300'
            }`}
          >
            {telemetry.waypointDistM}m
          </span>
        </div>
      )}

      {/* 3D PROJECTED LIVE DISPATCH AR BEACON MARKER */}
      {telemetry.dispatchActive && telemetry.dispatchVisible && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
          style={{left: `${dispX}%`, top: `${dispY}%`}}
        >
          <div className="w-7 h-7 border-2 border-orange-400 bg-orange-500/20 rotate-45 flex items-center justify-center">
            <div className="w-2 h-2 bg-orange-300" />
          </div>
          <span className="mt-1 px-1.5 py-0.5 rounded bg-[#180C06]/90 border border-orange-400/60 font-mono-num text-[10px] font-bold text-orange-300 whitespace-nowrap">
            DISPATCH · {telemetry.dispatchDistM}m
          </span>
        </div>
      )}

      {/* TOP HUD BAR (Safe-area padded so Z Fold & notches never cut off) */}
      <div
        className="absolute top-2 inset-x-0 flex items-start justify-between gap-2"
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left))',
          paddingRight: 'max(10px, env(safe-area-inset-right))',
        }}
      >
        {/* Top-Left: Compact Futuristic Telemetry Strip */}
        <div className="bg-[#08101C]/78 border border-sky-400/20 rounded-lg px-2.5 py-1.5 flex items-center gap-2.5">
          <div>
            <div className="text-[8px] text-slate-400 tracking-widest leading-none">IAS</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-white leading-tight">
              {telemetry.speedKmh}
              <span className="text-[9px] text-slate-400 ml-0.5 font-normal">km/h</span>
            </div>
          </div>
          <div className="h-5 w-px bg-white/12" />
          <div>
            <div className="flex items-baseline gap-1 leading-none">
              <span className="text-[8px] text-slate-400 tracking-widest">ALT</span>
              <span className="font-mono-num text-[8px] text-sky-400">{vsFormatted}</span>
            </div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-white leading-tight">
              {telemetry.altitudeM}
              <span className="text-[9px] text-slate-400 ml-0.5 font-normal">m</span>
            </div>
          </div>
          <div className="h-5 w-px bg-white/12 hidden sm:block" />
          <div className="hidden sm:block">
            <div className="flex items-center justify-between text-[8px] text-slate-400 leading-none">
              <span>HULL</span>
              <span className="font-mono-num text-slate-200 ml-1.5">{telemetry.hullPct}%</span>
            </div>
            <div className="w-12 h-1 bg-white/15 rounded-full overflow-hidden mt-1.5">
              <div
                className={`h-full ${
                  telemetry.hullPct > 45
                    ? 'bg-sky-400'
                    : telemetry.hullPct > 25
                      ? 'bg-amber-400'
                      : 'bg-red-500'
                }`}
                style={{width: `${telemetry.hullPct}%`}}
              />
            </div>
          </div>
          {showFps && (
            <div className="font-mono-num text-[10px] text-slate-300 pl-1">{telemetry.fps}</div>
          )}
        </div>

        {/* Top-Center: Slim Scrolling Compass & Objective */}
        <div className="flex flex-col items-center gap-1 min-w-0">
          <HeadingTape
            headingDeg={telemetry.headingDeg}
            waypointBearingDeg={telemetry.waypointBearingDeg}
            showWaypoint={telemetry.missionActive && telemetry.waypointTotal > 0}
          />
          {telemetry.objectiveText && (
            <div className="bg-[#08101C]/78 border border-white/12 rounded-md px-2.5 py-0.5 flex items-center gap-2 max-w-[210px] sm:max-w-[320px]">
              <span className="text-[10px] font-medium text-slate-100 truncate">
                {telemetry.objectiveText}
              </span>
              {telemetry.missionActive && telemetry.timeRemainingSec > 0 && (
                <span
                  className={`font-mono-num text-[10px] font-bold shrink-0 ${
                    telemetry.timeRemainingSec < 20 ? 'text-red-400' : 'text-sky-300'
                  }`}
                >
                  {formatClock(telemetry.timeRemainingSec)}
                </span>
              )}
            </div>
          )}

          {/* Live Timed Obstacle Challenge Scoreboard & Ghost Racer Split Strip */}
          {telemetry.missionActive && telemetry.missionType === 'obstacle_challenge' && (
            <div className="bg-[#0B1220]/84 border border-amber-400/35 rounded-md px-2.5 py-0.5 flex items-center gap-2.5 font-mono-num text-[10px]">
              <span className="text-amber-300 font-bold">
                {telemetry.challengeScore.toLocaleString()} PTS
              </span>
              <span className="text-sky-300 font-semibold">
                ×{Math.min(5, 1 + Math.floor(telemetry.challengeStreak / 2))}
              </span>
              {telemetry.ghostActive && telemetry.ghostDeltaSec !== null && (
                <span
                  className={`font-bold ${
                    telemetry.ghostDeltaSec <= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  GHOST {telemetry.ghostDeltaSec <= 0 ? '' : '+'}
                  {telemetry.ghostDeltaSec.toFixed(1)}s
                </span>
              )}
              {telemetry.challengePenaltySec > 0 && (
                <span className="text-red-400 font-bold">
                  +{telemetry.challengePenaltySec.toFixed(0)}s
                </span>
              )}
              {telemetry.challengeBestScore > 0 && (
                <span className="text-slate-400 hidden sm:inline">
                  BEST {telemetry.challengeBestScore.toLocaleString()}
                </span>
              )}
            </div>
          )}

          {/* Live Stunt & Proximity Combo HUD Banner */}
          {telemetry.stuntScore > 0 && (
            <div className="bg-[#120D06]/90 border border-amber-400/60 rounded-lg px-3 py-1 flex flex-col items-center gap-0.5 min-w-[180px] shadow-lg">
              <div className="flex items-center gap-2 text-[10px] font-display font-bold tracking-wider">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-200">{telemetry.stuntLabel}</span>
                <span className="font-mono-num text-emerald-300">×{telemetry.stuntMultiplier}</span>
                <span className="font-mono-num text-white">
                  +{(telemetry.stuntScore * telemetry.stuntMultiplier).toLocaleString()}
                </span>
              </div>
              <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-75"
                  style={{width: `${telemetry.stuntTimerPct}%`}}
                />
              </div>
            </div>
          )}

          {/* Live Free-Flight Radio Dispatch Alert Card */}
          {telemetry.dispatchActive && (
            <div className="pointer-events-auto bg-[#160B08]/92 border border-orange-400/60 rounded-lg px-3 py-1.5 flex items-center gap-2.5 max-w-[340px] shadow-xl">
              <Siren className="w-4 h-4 text-orange-400 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold text-orange-300 leading-tight">
                  <span className="truncate">{telemetry.dispatchTitle}</span>
                  <span className="font-mono-num text-white shrink-0">
                    {telemetry.dispatchDistM}m · {telemetry.dispatchTimeLeft}s
                  </span>
                </div>
                <div className="text-[10px] text-slate-200 truncate">{telemetry.dispatchObjective}</div>
              </div>
              {telemetry.dispatchCanDropFlare && (
                <button
                  type="button"
                  onClick={onDropRescueFlare}
                  className="min-h-[32px] px-2.5 rounded-md bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-bold text-[10px] tracking-wider shrink-0 cursor-pointer"
                >
                  FLARE (G)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Compact 3-Button Anchor (Map, SYS Drawer, Pause — never clips!) */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSysDrawerOpen(false);
              onToggleMap();
            }}
            aria-label="Open Tactical Map"
            className={`min-w-[38px] min-h-[38px] px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
              mapExpanded
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-[#08101C]/82 hover:bg-[#101E33] border-sky-400/25 text-sky-300'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSysDrawerOpen((v) => !v)}
            aria-label="Flight Systems Menu"
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
              sysDrawerOpen
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-[#08101C]/82 hover:bg-[#101E33] border-sky-400/30 text-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>SYS</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause"
            className="min-w-[38px] min-h-[38px] rounded-lg bg-[#08101C]/82 hover:bg-[#101E33] border border-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>

          {/* Futuristic Slide-Out Right-Edge Systems Drawer */}
          <div
            className={`absolute top-11 right-0 w-[210px] bg-[#081222]/90 border border-sky-400/30 rounded-xl p-2 flex flex-col gap-1.5 shadow-2xl transition-all duration-200 origin-top-right ${
              sysDrawerOpen
                ? 'opacity-100 translate-x-0 pointer-events-auto'
                : 'opacity-0 translate-x-6 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between px-1.5 pb-1 border-b border-white/10">
              <span className="text-[9px] font-bold tracking-widest text-sky-400">
                FLIGHT SYSTEMS
              </span>
              <button
                type="button"
                onClick={() => setSysDrawerOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onCycleCamera}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-[11px] text-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                <span>Camera</span>
              </span>
              <span className="font-mono-num text-sky-300">{cameraLabel}</span>
            </button>

            <button
              type="button"
              onClick={onCycleWeather}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-[11px] text-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <WeatherIcon className="w-3.5 h-3.5 text-sky-400" />
                <span>Weather</span>
              </span>
              <span className="font-mono-num text-sky-300">{weatherLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSysDrawerOpen(false);
                onToggleMap();
              }}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-[11px] text-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MapIcon className="w-3.5 h-3.5 text-sky-400" />
                <span>Tactical Map</span>
              </span>
              <span className="font-mono-num text-slate-400">FULL</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSysDrawerOpen(false);
                onTogglePhotoMode();
              }}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-[11px] text-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Aperture className="w-3.5 h-3.5 text-amber-300" />
                <span>Photo Mode</span>
              </span>
              <span className="font-mono-num text-amber-300">KEY P</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSysDrawerOpen(false);
                onOpenPassport();
              }}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-[11px] text-slate-100 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-emerald-300" />
                <span>Passport</span>
              </span>
              <span className="font-mono-num text-emerald-300">
                {telemetry.discoveredCount}/{telemetry.totalDiscoveries}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDynamicCycle}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                dynamicTimeCycle
                  ? 'bg-amber-400/20 border-amber-400/60 text-amber-200 font-semibold'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>Live Sun</span>
              </span>
              <span className="font-mono-num">{dynamicTimeCycle ? 'CYCLE' : 'LOCK'}</span>
            </button>

            <button
              type="button"
              onClick={onCycleSmokeTrail}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                smokeTrailMode !== 'off'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 font-semibold'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Wind className="w-3.5 h-3.5 text-cyan-300" />
                <span>Airshow Smoke</span>
              </span>
              <span className="font-mono-num text-cyan-300">
                {SMOKE_TRAIL_LABELS[smokeTrailMode]}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSysDrawerOpen(false);
                onLaunchFireworks();
              }}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 flex items-center justify-between text-[11px] text-amber-200 font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Fireworks</span>
              </span>
              <span className="font-mono-num text-amber-300">KEY J</span>
            </button>

            {telemetry.missionType === 'free_flight' && (
              <button
                type="button"
                onClick={() => {
                  setSysDrawerOpen(false);
                  onTriggerDispatch();
                }}
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/40 flex items-center justify-between text-[11px] text-orange-200 font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Siren className="w-3.5 h-3.5 text-orange-300" />
                  <span>New Dispatch</span>
                </span>
                <span className="font-mono-num text-orange-300">CALL</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleLandingAssist}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                telemetry.landingAssistActive
                  ? 'bg-sky-500 text-slate-950 border-sky-300 font-semibold'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Target className="w-3.5 h-3.5" />
                <span>Land Assist</span>
              </span>
              <span className="font-mono-num">{telemetry.landingAssistActive ? 'ON' : 'OFF'}</span>
            </button>

            {/* Phone Tilt Quick Controls inside Drawer */}
            <div className="pt-1 border-t border-white/10 flex flex-col gap-1">
              <button
                type="button"
                onClick={onToggleTiltSteering}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                  tiltSteering
                    ? 'bg-sky-500/20 border-sky-400/70 text-white font-semibold'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                  <span>Tilt Axis</span>
                </span>
                <span className="font-mono-num text-sky-300">{tiltSteering ? 'ON' : 'OFF'}</span>
              </button>

              {tiltSteering && (
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={onRecenterTilt}
                    className="min-h-[32px] px-2 rounded-md bg-white/8 hover:bg-white/14 text-[10px] text-sky-300 font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>Zero</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleInvertTiltPitch}
                    className="min-h-[32px] px-2 rounded-md bg-white/8 hover:bg-white/14 text-[10px] text-slate-200 font-semibold cursor-pointer"
                  >
                    Pitch: {invertTiltPitch ? 'INV' : 'STD'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* COMPACT VECTOR MINIMAP (Larger tablets/desktop only; phones open full map from SYS drawer) */}
      <div
        className={mapExpanded ? '' : 'hidden lg:block absolute top-14'}
        style={mapExpanded ? undefined : {left: 'max(10px, env(safe-area-inset-left))'}}
      >
        <TacticalMap
          telemetry={telemetry}
          expanded={mapExpanded}
          onToggleExpand={onToggleMap}
          onActivateGodMode={onActivateGodMode}
          onAccessDenied={onAccessDenied}
        />
      </div>

      {/* BRIEF TILT CALIBRATION / PERMISSION NOTICE */}
      {tiltNotice && (
        <div className="absolute top-[74px] left-1/2 -translate-x-1/2 bg-[#081222]/90 border border-sky-400/45 rounded-lg px-3 py-1 text-[11px] text-sky-200 whitespace-nowrap">
          {tiltNotice}
        </div>
      )}

      {/* BOTTOM-LEFT: COMPACT TILT FLIP SWITCH + SMALLER ERGONOMIC JOYSTICK */}
      <div
        className="pointer-events-auto absolute bottom-3 flex flex-col items-start gap-1.5"
        style={{left: 'max(10px, env(safe-area-inset-left))'}}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTiltSteering}
            title="Flip switch to steer by tilting your phone (T)"
            className={`min-h-[32px] pl-2 pr-1.5 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer transition-colors ${
              tiltSteering
                ? 'bg-[#0C2038]/90 border-sky-400/75 text-white'
                : 'bg-[#08101C]/78 hover:bg-[#101E33] border-white/15 text-slate-300'
            }`}
          >
            <Smartphone
              className={`w-3 h-3 ${tiltSteering ? 'text-sky-400' : 'text-slate-400'}`}
            />
            <span className="text-[10px] font-semibold tracking-wider">TILT</span>
            <span
              className={`relative inline-flex w-7 h-4 rounded-full transition-colors ${
                tiltSteering ? 'bg-sky-400' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                  tiltSteering ? 'translate-x-[14px]' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>

          {tiltSteering && (
            <button
              type="button"
              onClick={onRecenterTilt}
              title="Recenter current phone hold angle"
              className="min-h-[32px] px-2 rounded-lg bg-[#08101C]/82 hover:bg-[#101E33] border border-sky-400/35 text-[10px] font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
            >
              <Crosshair className="w-3 h-3" />
              <span>ZERO</span>
            </button>
          )}
        </div>

        {/* Compact Virtual Steering Joystick */}
        <div
          ref={joyRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className={`touch-control relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#08101C]/62 border flex items-center justify-center transition-colors ${
            tiltSteering ? 'border-sky-400/60' : 'border-white/22'
          }`}
        >
          <div className="absolute inset-4 rounded-full border border-white/10" />
          <div className="absolute w-full h-px bg-white/8" />
          <div className="absolute h-full w-px bg-white/8" />
          <span className="absolute top-1 text-[7px] font-mono-num text-slate-400">
            {invertPitch ? 'DN' : 'UP'}
          </span>
          <span className="absolute bottom-1 text-[7px] font-mono-num text-slate-400">
            {invertPitch ? 'UP' : 'DN'}
          </span>

          <div
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-sky-500/25 border-2 border-sky-400 flex items-center justify-center shadow-lg"
            style={{transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`}}
          >
            <div className="w-3 h-3 rounded-full bg-white/90" />
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER: MILITARY TAC-SCANNER (SPECTRE-X9) OR 6-STATION AURELIA FM RADIO BAR */}
      <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-30">
        {scannerOnlyRadio ? (
          <>
            {/* Military Police & Air-Patrol TAC-SCANNER Slide-Up Drawer (Zero FM Music) */}
            <div
              className={`w-[272px] sm:w-[320px] bg-[#07140E]/95 border border-emerald-400/40 rounded-xl p-2 flex flex-col gap-1 shadow-2xl transition-all duration-200 origin-bottom ${
                radioDrawerOpen
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-3 pointer-events-none hidden'
              }`}
            >
              <div className="flex items-center justify-between px-1 pb-1 border-b border-emerald-400/20">
                <span className="text-[9px] font-bold tracking-widest text-emerald-300 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  <span>VHF TAC-SCANNER (NO FM RADIO)</span>
                </span>
                <span className="text-[9px] font-mono-num text-emerald-500/80">KEY R</span>
              </div>
              {SCANNER_CHANNELS.map((ch) => {
                const selected = scannerStatus.channelId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelectScannerChannel(ch.id);
                      setRadioDrawerOpen(false);
                    }}
                    className={`min-h-[38px] w-full text-left px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-emerald-500/22 border-emerald-400/75 text-white'
                        : 'bg-white/4 hover:bg-emerald-500/10 border-white/10 text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-num text-[10px] font-bold text-emerald-300">
                          {ch.frequency}
                        </span>
                        <span className="font-display text-[11px] font-bold truncate">
                          {ch.name}
                        </span>
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">{ch.agency}</div>
                    </div>
                    <span className="text-[9px] font-mono-num font-bold text-emerald-300 shrink-0">
                      {selected ? 'LOCKED' : 'VHF'}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onSelectScannerChannel('off');
                  setRadioDrawerOpen(false);
                }}
                className={`min-h-[34px] w-full px-2.5 py-1 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                  scannerStatus.channelId === 'off'
                    ? 'bg-white/12 border-emerald-400/40 text-white font-semibold'
                    : 'bg-white/3 hover:bg-white/8 border-white/8 text-slate-400'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <VolumeX className="w-3 h-3" />
                  <span>Scanner Squelched (Off)</span>
                </span>
                <span className="text-[9px] text-slate-500">Silent Cockpit</span>
              </button>
            </div>

            {/* Compact Military TAC-SCANNER Strip */}
            <div className="flex items-center bg-[#07140E]/88 border border-emerald-400/45 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={onCycleScannerChannel}
                title="Cycle Encrypted VHF Scanner Channel (R)"
                className="min-h-[34px] px-2.5 py-1 hover:bg-emerald-500/12 flex items-center gap-2 cursor-pointer text-left"
              >
                <Radio
                  className={`w-3.5 h-3.5 shrink-0 ${
                    scannerStatus.channelId === 'off'
                      ? 'text-slate-500'
                      : scannerStatus.isTransmitting
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                  }`}
                />
                <div className="min-w-0 max-w-[140px] sm:max-w-[215px]">
                  <div className="flex items-center gap-1 leading-none">
                    <span className="font-mono-num text-[9px] font-bold whitespace-nowrap text-emerald-300">
                      {scannerStatus.channel ? scannerStatus.channel.frequency : 'SQL'}
                    </span>
                    <span className="font-display text-[10px] font-bold text-white truncate">
                      {scannerStatus.isTransmitting
                        ? `RX · ${scannerStatus.callsign}`
                        : scannerStatus.channel
                          ? scannerStatus.channel.name
                          : 'TAC-SCANNER OFF'}
                    </span>
                  </div>
                  <div className="text-[9px] text-emerald-200/80 truncate leading-tight mt-0.5">
                    {scannerStatus.transcript}
                  </div>
                </div>
              </button>

              <div className="w-px h-5 bg-emerald-400/25" />

              <button
                type="button"
                onClick={() => setRadioDrawerOpen((v) => !v)}
                aria-label="Open TAC-SCANNER Channels"
                className={`min-h-[34px] px-2.5 text-[9px] font-bold tracking-wider cursor-pointer transition-colors ${
                  radioDrawerOpen
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-emerald-300 hover:bg-emerald-500/15 hover:text-white'
                }`}
              >
                CH
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Slide-out 6-Station FM Tuner Drawer (2-col grid for compact landscape fit) */}
            <div
              className={`w-[296px] sm:w-[360px] bg-[#081222]/94 border border-sky-400/30 rounded-xl p-2 flex flex-col gap-1.5 shadow-2xl transition-all duration-200 origin-bottom ${
                radioDrawerOpen
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-3 pointer-events-none hidden'
              }`}
            >
              <div className="flex items-center justify-between px-1 pb-1 border-b border-white/10">
                <span className="text-[9px] font-bold tracking-widest text-sky-400">
                  AURELIA FM TUNER (7 STATIONS)
                </span>
                <span className="text-[9px] font-mono-num text-slate-500">KEY R</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {RADIO_STATIONS.map((st) => {
                  const selected = radioStation === st.id;
                  const isTalk = st.id === 'talk_radio';
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        onSelectRadioStation(st.id);
                        setRadioDrawerOpen(false);
                      }}
                      className={`min-h-[40px] w-full text-left px-2 py-1 rounded-lg border flex flex-col justify-center cursor-pointer transition-colors ${
                        isTalk ? 'col-span-2' : ''
                      } ${
                        selected
                          ? 'bg-white/14 border-sky-400/70 text-white'
                          : isTalk
                            ? 'bg-emerald-500/8 hover:bg-emerald-500/14 border-emerald-400/25 text-slate-100'
                            : 'bg-white/4 hover:bg-white/8 border-white/8 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-mono-num text-[9px] font-bold"
                          style={{color: st.accentHex}}
                        >
                          {st.frequency}
                        </span>
                        <span className="text-[8px] font-semibold text-slate-400 shrink-0">
                          {st.vibe}
                        </span>
                      </div>
                      <div className="font-display text-[10px] font-bold truncate leading-tight mt-0.5">
                        {st.name}
                        {isTalk && (
                          <span className="font-sans font-normal text-[9px] text-slate-300 ml-1.5">
                            — Dale &amp; Margo Stories
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectRadioStation('off');
                  setRadioDrawerOpen(false);
                }}
                className={`min-h-[32px] w-full px-2.5 py-1 rounded-lg border flex items-center justify-between text-[11px] cursor-pointer ${
                  radioStation === 'off'
                    ? 'bg-white/12 border-white/30 text-white font-semibold'
                    : 'bg-white/3 hover:bg-white/8 border-white/8 text-slate-400'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <VolumeX className="w-3 h-3" />
                  <span>Radio Off</span>
                </span>
                <span className="text-[9px] text-slate-500">Engine Only</span>
              </button>
            </div>

            {/* Slim Compact FM Strip */}
            <div className="flex items-center bg-[#08101C]/82 border border-white/15 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={onCycleRadioStation}
                title="Cycle FM Station (R)"
                className="min-h-[34px] px-2.5 py-1 hover:bg-white/8 flex items-center gap-2 cursor-pointer text-left"
              >
                <Radio
                  className="w-3.5 h-3.5 shrink-0"
                  style={{color: activeStation ? activeStation.accentHex : '#64748B'}}
                />
                <div className="min-w-0 max-w-[125px] sm:max-w-[185px]">
                  <div className="flex items-center gap-1 leading-none">
                    <span
                      className="font-mono-num text-[9px] font-bold whitespace-nowrap"
                      style={{color: activeStation ? activeStation.accentHex : '#94A3B8'}}
                    >
                      {activeStation ? activeStation.frequency : 'OFF'}
                    </span>
                    <span className="font-display text-[10px] font-bold text-white truncate">
                      {activeStation ? activeStation.name : 'FM RADIO'}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-400 truncate leading-tight mt-0.5">
                    {activeStation ? radioNowPlaying.trackTitle : 'Tap to tune'}
                  </div>
                </div>
              </button>

              <div className="w-px h-5 bg-white/12" />

              <button
                type="button"
                onClick={() => setRadioDrawerOpen((v) => !v)}
                aria-label="Open Radio Station Picker"
                className={`min-h-[34px] px-2 text-[9px] font-bold tracking-wider cursor-pointer transition-colors ${
                  radioDrawerOpen
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                DIAL
              </button>
            </div>
          </>
        )}
      </div>

      {/* BOTTOM-RIGHT: COMPACT FLIGHT CONTROLS (More open viewport on phones!) */}
      <div
        className="pointer-events-auto absolute bottom-3 flex items-end gap-2"
        style={{right: 'max(10px, env(safe-area-inset-right))'}}
      >
        {/* Exclusive Military 6-DOF Aerobatics Controls (SPECTRE-X9 Phantom ONLY) */}
        {telemetry.isAerobatic && (
          <div className="flex flex-col items-center gap-1.5">
            {(telemetry.activeManeuver || telemetry.isInverted) && (
              <div className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[8px] font-mono-num font-bold tracking-wider text-emerald-300 uppercase">
                {telemetry.activeManeuver === 'loop'
                  ? 'LOOP 360°'
                  : telemetry.activeManeuver
                    ? 'BARREL ROLL'
                    : 'INVERTED'}
              </div>
            )}
            <button
              type="button"
              onClick={() => onTriggerManeuver('loop')}
              title="360° Loop-de-Loop (Key X) — Military Craft Only"
              className={`touch-control w-12 h-11 sm:w-14 sm:h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                telemetry.activeManeuver === 'loop'
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-[#071610]/84 text-emerald-300 border-emerald-400/45 hover:bg-[#0c261c]'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="text-[8px] font-bold tracking-wider">LOOP</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onTriggerManeuver(
                  telemetry.activeManeuver === 'roll_left' ? 'roll_right' : 'roll_left',
                )
              }
              title="360° Barrel Roll (Keys Z / V) — Military Craft Only"
              className={`touch-control w-12 h-11 sm:w-14 sm:h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                telemetry.activeManeuver === 'roll_left' ||
                telemetry.activeManeuver === 'roll_right'
                  ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-[#071610]/84 text-emerald-300 border-emerald-400/45 hover:bg-[#0c261c]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-[8px] font-bold tracking-wider">ROLL</span>
            </button>
          </div>
        )}

        {/* Brake & Boost column */}
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setBoostHeld(true);
              onUpdateInput({boost: true});
            }}
            onPointerUp={() => {
              setBoostHeld(false);
              onUpdateInput({boost: false});
            }}
            onPointerCancel={() => {
              setBoostHeld(false);
              onUpdateInput({boost: false});
            }}
            className={`touch-control w-12 h-12 sm:w-14 sm:h-14 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              boostHeld || telemetry.isBoosting
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-[#08101C]/78 text-sky-400 border-sky-400/35 hover:bg-[#0D1A2E]'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span className="font-mono-num text-[9px] font-bold">
              {telemetry.boostEnergyPct}%
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setBrakeHeld(true);
              setThrottleVal(0);
              onUpdateInput({brake: true, throttle: 0});
            }}
            onPointerUp={() => {
              setBrakeHeld(false);
              onUpdateInput({brake: false});
            }}
            onPointerCancel={() => {
              setBrakeHeld(false);
              onUpdateInput({brake: false});
            }}
            className={`touch-control w-12 h-11 sm:w-14 sm:h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              brakeHeld
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-[#08101C]/78 text-slate-200 border-white/15 hover:bg-[#111D2F]'
            }`}
          >
            <Octagon className="w-3.5 h-3.5" />
            <span className="text-[8px] font-semibold tracking-wider">BRK</span>
          </button>
        </div>

        {/* VTOL Vertical Thrust (Ascend / Descend) */}
        <div className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setVtolDir(1);
              onUpdateInput({verticalThrust: 1});
            }}
            onPointerUp={() => {
              setVtolDir(0);
              onUpdateInput({verticalThrust: 0});
            }}
            onPointerCancel={() => {
              setVtolDir(0);
              onUpdateInput({verticalThrust: 0});
            }}
            className={`touch-control w-11 h-12 sm:w-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              vtolDir === 1
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-[#08101C]/78 text-white border-white/15'
            }`}
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-[8px] font-semibold">UP</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setVtolDir(-1);
              onUpdateInput({verticalThrust: -1});
            }}
            onPointerUp={() => {
              setVtolDir(0);
              onUpdateInput({verticalThrust: 0});
            }}
            onPointerCancel={() => {
              setVtolDir(0);
              onUpdateInput({verticalThrust: 0});
            }}
            className={`touch-control w-11 h-12 sm:w-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              vtolDir === -1
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-[#08101C]/78 text-white border-white/15'
            }`}
          >
            <ArrowDown className="w-4 h-4" />
            <span className="text-[8px] font-semibold">DN</span>
          </button>
        </div>

        {/* Precision Vertical Throttle Slider */}
        <div
          ref={throttleRef}
          onPointerDown={handleThrottleDown}
          onPointerMove={handleThrottleMove}
          onPointerUp={handleThrottleUp}
          onPointerCancel={handleThrottleUp}
          className="touch-control relative w-11 h-26 sm:w-12 sm:h-30 rounded-xl bg-[#08101C]/78 border border-white/22 overflow-hidden flex flex-col justify-end p-1"
        >
          <div
            className="w-full rounded-lg bg-sky-500/80 transition-all duration-75"
            style={{
              height: `${Math.max(10, Math.round((throttleVal || telemetry.throttlePct / 100) * 100))}%`,
            }}
          />
          <span className="absolute inset-x-0 top-1.5 text-center font-mono-num text-[9px] font-bold text-white">
            {Math.round((throttleVal || telemetry.throttlePct / 100) * 100)}%
          </span>
          <span className="absolute inset-x-0 bottom-1 text-center text-[7px] tracking-widest text-white/80 font-semibold">
            THR
          </span>
        </div>
      </div>
    </div>
  );
};
