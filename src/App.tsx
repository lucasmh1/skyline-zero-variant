/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useRef, useState} from 'react';
import {
  RADIO_ORDER,
  RADIO_STATIONS,
  SCANNER_CHANNELS,
  type RadioStationInfo,
  type ScannerChannelInfo,
} from './game/audio/RadioEngine';
import {SaveManager} from './game/core/SaveManager';
import {SkylineEngine} from './game/core/SkylineEngine';
import {
  AIRCRAFT_CATALOG,
  DISCOVERY_CATALOG,
  MISSIONS,
  SECRET_MILITARY_AIRCRAFT_ID,
} from './game/data/catalog';
import type {
  AircraftCustomization,
  CameraMode,
  DailyRewardDay,
  DiscoveryDefinition,
  FlightControlsInput,
  GameSettings,
  GhostFrame,
  MissionDefinition,
  MissionResult,
  PlayerSaveData,
  RadioStationId,
  ScannerChannelId,
  ScreenId,
  TelemetrySnapshot,
  TimeOfDay,
  UpgradeKey,
  WeatherMode,
} from './game/types';
import {
  AircraftSelectScreen,
  GarageScreen,
  UpgradeShopScreen,
} from './game/ui/AircraftAndGarageScreens';
import {DailyRewardsModal} from './game/ui/DailyRewardsModal';
import {FlightHud} from './game/ui/FlightHud';
import {MainMenu} from './game/ui/MainMenu';
import {MilitaryUnlockSplash} from './game/ui/MilitaryUnlockSplash';
import {MissionSelectScreen} from './game/ui/MissionSelectScreen';
import {
  MissionCompleteScreen,
  PauseMenu,
  ProgressionScreen,
} from './game/ui/PauseAndResultScreens';
import {PilotsPassportModal} from './game/ui/PilotsPassportModal';
import {SplashScreen} from './game/ui/SplashScreen';
import {
  FALLBACK_MANIFEST,
  fetchLatestManifest,
  INSTALLED_VERSION_KEY,
  UpdateManagerOverlay,
  type ReleaseManifest,
  type UpdateStage,
} from './game/ui/UpdateManagerOverlay';
import type {RingBoostHit, SmokeTrailMode} from './game/world/AirshowSpectacle';

const INITIAL_TELEMETRY: TelemetrySnapshot = {
  speedKmh: 0,
  altitudeM: 12,
  verticalSpeedMs: 0,
  headingDeg: 0,
  pitchDeg: 0,
  rollDeg: 0,
  throttlePct: 0,
  boostEnergyPct: 100,
  hullPct: 100,
  isLanded: true,
  isBoosting: false,
  landingAssistActive: false,
  isAerobatic: false,
  isInverted: false,
  activeManeuver: null,
  nearestPadName: 'Skyline Hangar Pad',
  nearestPadDistM: 0,
  aircraftX: 120,
  aircraftZ: 10,
  missionActive: false,
  missionTitle: 'Free Flight',
  missionType: 'free_flight',
  objectiveText: '',
  waypointIndex: 0,
  waypointTotal: 0,
  waypointDistM: 0,
  waypointBearingDeg: 0,
  waypointScreenX: 0.5,
  waypointScreenY: 0.5,
  waypointVisible: false,
  timeRemainingSec: 0,
  elapsedSec: 0,
  comfortPct: 100,
  cargoLoaded: false,
  fps: 60,
  activeWeather: 'clear',
  visibilityKm: 15.0,
  flightEfficiencyPct: 92,
  weatherDragPenaltyPct: 0,
  missionWaypoints: [],
  challengeScore: 0,
  challengeStreak: 0,
  challengePenaltySec: 0,
  challengeBestScore: 0,
  stuntScore: 0,
  stuntMultiplier: 1,
  stuntLabel: '',
  stuntTimerPct: 0,
  dispatchActive: false,
  dispatchKind: null,
  dispatchTitle: '',
  dispatchObjective: '',
  dispatchDistM: 0,
  dispatchTimeLeft: 0,
  dispatchCanDropFlare: false,
  dispatchScreenX: 0.5,
  dispatchScreenY: 0.5,
  dispatchVisible: false,
  ghostActive: false,
  ghostDeltaSec: null,
  discoveredCount: 0,
  totalDiscoveries: DISCOVERY_CATALOG.length,
};

function getInitialNowPlaying(stationId: RadioStationId): {
  station: RadioStationInfo | null;
  trackTitle: string;
  artist: string;
} {
  if (stationId === 'off') {
    return {station: null, trackTitle: 'Radio Off', artist: 'Tap to tune FM'};
  }
  const st = RADIO_STATIONS.find((s) => s.id === stationId) ?? RADIO_STATIONS[0];
  return {station: st, trackTitle: st.tracks[0].title, artist: st.tracks[0].artist};
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkylineEngine | null>(null);

  const [save, setSave] = useState<PlayerSaveData>(() => SaveManager.load());
  const saveRef = useRef<PlayerSaveData>(save);
  saveRef.current = save;

  const [screen, setScreen] = useState<ScreenId>('splash');
  const screenRef = useRef<ScreenId>(screen);
  screenRef.current = screen;

  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const showDailyModalRef = useRef(false);
  showDailyModalRef.current = showDailyModal;
  const [showPassportModal, setShowPassportModal] = useState(false);
  const showPassportModalRef = useRef(false);
  showPassportModalRef.current = showPassportModal;
  const [photoMode, setPhotoMode] = useState(false);
  const photoModeRef = useRef(false);
  photoModeRef.current = photoMode;
  const [smokeTrailMode, setSmokeTrailMode] = useState<SmokeTrailMode>('off');
  const [celebrationBanner, setCelebrationBanner] = useState<{
    title: string;
    subtitle: string;
    accent: 'emerald' | 'amber' | 'orange' | 'sky' | 'rose';
  } | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const [showMilitaryUnlockSplash, setShowMilitaryUnlockSplash] = useState(false);
  const showMilitaryUnlockSplashRef = useRef(false);
  showMilitaryUnlockSplashRef.current = showMilitaryUnlockSplash;
  const [justClaimedDaily, setJustClaimedDaily] = useState<DailyRewardDay | null>(null);
  const [justUnlockedSecret, setJustUnlockedSecret] = useState(false);

  // Automatic startup update check + interactive update splash + squeaky-clean refresh state
  const [installedVersion, setInstalledVersion] = useState<string>(() => {
    try {
      return window.localStorage.getItem(INSTALLED_VERSION_KEY) || '2.3.0';
    } catch {
      return '2.3.0';
    }
  });
  const [updateManifest, setUpdateManifest] = useState<ReleaseManifest>(FALLBACK_MANIFEST);
  const [updateStage, setUpdateStage] = useState<UpdateStage>('idle');
  const pendingStartupUpdateRef = useRef(false);
  const introFinishedRef = useRef(false);

  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);
  const [activeMission, setActiveMission] = useState<MissionDefinition | null>(null);
  const [missionResult, setMissionResult] = useState<MissionResult | null>(null);
  const [missionSelectTab, setMissionSelectTab] = useState<'all' | 'obstacle' | 'contracts'>('all');
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapExpandedRef = useRef(false);
  mapExpandedRef.current = mapExpanded;

  const [tiltNotice, setTiltNotice] = useState<string | null>(null);
  const tiltNoticeTimerRef = useRef<number | null>(null);
  const tiltNeutralRef = useRef<{pitchDeg: number; rollDeg: number; gravitySign: number} | null>(
    null,
  );
  const tiltSmoothRef = useRef({x: 0, y: 0});

  const [radioNowPlaying, setRadioNowPlaying] = useState(() =>
    getInitialNowPlaying(save.settings.radioStation),
  );
  const [scannerStatus, setScannerStatus] = useState<{
    channel: ScannerChannelInfo | null;
    channelId: ScannerChannelId;
    callsign: string;
    transcript: string;
    isTransmitting: boolean;
  }>({
    channel: SCANNER_CHANNELS[0],
    channelId: SCANNER_CHANNELS[0].id,
    callsign: SCANNER_CHANNELS[0].name,
    transcript: `Monitoring ${SCANNER_CHANNELS[0].frequency} · ${SCANNER_CHANNELS[0].agency}`,
    isTransmitting: false,
  });

  const activeSpec =
    AIRCRAFT_CATALOG.find((a) => a.id === save.selectedAircraftId) ?? AIRCRAFT_CATALOG[0];
  const isMilitaryScannerCraft = Boolean(activeSpec.scannerOnlyRadio);

  const showTiltToast = useCallback((msg: string) => {
    setTiltNotice(msg);
    if (tiltNoticeTimerRef.current !== null) {
      window.clearTimeout(tiltNoticeTimerRef.current);
    }
    tiltNoticeTimerRef.current = window.setTimeout(() => {
      setTiltNotice(null);
    }, 2400);
  }, []);

  const showBanner = useCallback(
    (title: string, subtitle: string, accent: 'emerald' | 'amber' | 'orange' | 'sky' | 'rose') => {
      setCelebrationBanner({title, subtitle, accent});
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setCelebrationBanner(null);
      }, 4200);
    },
    [],
  );

  const commitSave = useCallback((updater: (prev: PlayerSaveData) => PlayerSaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      SaveManager.save(next);
      engineRef.current?.syncSave(next);
      return next;
    });
  }, []);

  const handleSelectRadioStation = useCallback(
    (station: RadioStationId) => {
      engineRef.current?.audio.unlock();
      engineRef.current?.audio.setRadioStation(station);
      commitSave((prev) => ({
        ...prev,
        settings: {...prev.settings, radioStation: station},
      }));
      const np = engineRef.current?.audio.radio.getNowPlaying() ?? getInitialNowPlaying(station);
      setRadioNowPlaying(np);
    },
    [commitSave],
  );

  const handleCycleRadioStation = useCallback(() => {
    const cur = saveRef.current.settings.radioStation;
    const idx = RADIO_ORDER.indexOf(cur);
    const next = RADIO_ORDER[(idx + 1) % RADIO_ORDER.length];
    handleSelectRadioStation(next);
  }, [handleSelectRadioStation]);

  const handleSelectScannerChannel = useCallback((ch: ScannerChannelId) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.setScannerChannel(ch);
    const st = engineRef.current?.audio.radio.getScannerStatus();
    if (st) setScannerStatus(st);
  }, []);

  const handleCycleScannerChannel = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.cycleScannerChannel();
    const st = engineRef.current?.audio.radio.getScannerStatus();
    if (st) setScannerStatus(st);
  }, []);

  const handleRecenterTilt = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    tiltNeutralRef.current = null;
    tiltSmoothRef.current = {x: 0, y: 0};
    if (engineRef.current) {
      engineRef.current.tiltInput = {x: 0, y: 0};
    }
    showTiltToast('Tilt Axis recentered to current hold');
  }, [showTiltToast]);

  const handleToggleTiltSteering = useCallback(async () => {
    const currentlyOn = saveRef.current.settings.tiltSteering;
    engineRef.current?.audio.playUiClick();

    if (currentlyOn) {
      tiltNeutralRef.current = null;
      tiltSmoothRef.current = {x: 0, y: 0};
      if (engineRef.current) {
        engineRef.current.tiltInput = {x: 0, y: 0};
      }
      commitSave((prev) => ({
        ...prev,
        settings: {...prev.settings, tiltSteering: false},
      }));
      showTiltToast('Phone Tilt Steering OFF');
      return;
    }

    // Request iOS Safari DeviceMotion permission when required
    const maybeMotionReq = (
      window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      }
    )?.requestPermission;

    if (typeof maybeMotionReq === 'function') {
      try {
        const res = await maybeMotionReq();
        if (res !== 'granted') {
          showTiltToast('Motion sensor permission denied');
          return;
        }
      } catch {
        showTiltToast('Motion sensor unavailable on this device');
        return;
      }
    }

    // Capture current holding angle on next sensor sample
    tiltNeutralRef.current = null;
    tiltSmoothRef.current = {x: 0, y: 0};
    commitSave((prev) => ({
      ...prev,
      settings: {...prev.settings, tiltSteering: true},
    }));
    showTiltToast('Tilt Axis ON · Calibrated to current hold');
  }, [commitSave, showTiltToast]);

  // Mount Three.js + Rapier engine once inside dedicated empty ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new SkylineEngine(container, saveRef.current, {
      onTelemetry: (snap) => setTelemetry(snap),
      onFlightStatsDelta: (deltaSec, deltaKm, rings, perfectLandings) => {
        commitSave((prev) => ({
          ...prev,
          stats: {
            ...prev.stats,
            totalFlightSec: prev.stats.totalFlightSec + deltaSec,
            totalDistanceKm: prev.stats.totalDistanceKm + deltaKm,
            ringsCleared: prev.stats.ringsCleared + rings,
            perfectLandings: prev.stats.perfectLandings + perfectLandings,
          },
        }));
      },
      onMissionComplete: (res) => {
        let finalRes: MissionResult = res;
        commitSave((prev) => {
          const {xp, level, leveledUp} = SaveManager.applyXpGain(prev, res.xpEarned);

          const prevRec = prev.missionRecords[res.missionId];
          const gradeRank = (g: string | null | undefined) =>
            g === 'S' ? 4 : g === 'A' ? 3 : g === 'B' ? 2 : g === 'C' ? 1 : 0;

          const bestGrade =
            res.success && gradeRank(res.grade) >= gradeRank(prevRec?.bestGrade)
              ? (res.grade as 'S' | 'A' | 'B' | 'C')
              : prevRec?.bestGrade ?? null;

          const bestTimeSec =
            res.success &&
            (prevRec?.bestTimeSec == null || res.elapsedSec < prevRec.bestTimeSec)
              ? res.elapsedSec
              : prevRec?.bestTimeSec ?? null;

          let nextChallengeHighScores = prev.challengeHighScores ?? {};
          let isNewHighScore = false;
          let isNewBestTime = false;
          let leaderboardRank: number | null = null;

          if (res.success && res.missionType === 'obstacle_challenge') {
            const craft =
              AIRCRAFT_CATALOG.find((a) => a.id === prev.selectedAircraftId) ?? AIRCRAFT_CATALOG[0];
            const outcome = SaveManager.recordChallengeHighScore(
              nextChallengeHighScores[res.missionId],
              {
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                callsign: prev.callsign,
                score: res.score,
                timeSec: Number(res.elapsedSec.toFixed(2)),
                grade: (res.grade === 'F' ? 'C' : res.grade) as 'S' | 'A' | 'B' | 'C',
                aircraftId: craft.id,
                aircraftName: craft.name,
                cleanRun: (res.collisionsCount ?? 0) === 0,
                dateIso: new Date().toISOString(),
              },
            );
            nextChallengeHighScores = {
              ...nextChallengeHighScores,
              [res.missionId]: outcome.updatedBoard,
            };
            isNewHighScore = outcome.isNewHighScore;
            isNewBestTime = outcome.isNewBestTime;
            leaderboardRank = outcome.rank;
          }

          finalRes = {
            ...res,
            leveledUp,
            newLevel: level,
            isNewHighScore,
            isNewBestTime,
            leaderboardRank,
          };

          return {
            ...prev,
            credits: prev.credits + res.creditsEarned,
            xp,
            level,
            stats: {
              ...prev.stats,
              missionsCompleted: prev.stats.missionsCompleted + (res.success ? 1 : 0),
              totalCreditsEarned: prev.stats.totalCreditsEarned + res.creditsEarned,
            },
            missionRecords: {
              ...prev.missionRecords,
              [res.missionId]: {
                completed: Boolean(prevRec?.completed || res.success),
                bestScore: Math.max(prevRec?.bestScore ?? 0, res.score),
                bestTimeSec,
                bestGrade,
                completions: (prevRec?.completions ?? 0) + (res.success ? 1 : 0),
              },
            },
            challengeHighScores: nextChallengeHighScores,
          };
        });
        setMissionResult(finalRes);
        setScreen('mission_complete');
      },
      onDiscoveryUnlocked: (d: DiscoveryDefinition) => {
        commitSave((prev) => {
          const existing = prev.discoveredIds ?? [];
          if (existing.includes(d.id)) return prev;
          const {xp, level} = SaveManager.applyXpGain(prev, d.xpReward);
          return {
            ...prev,
            credits: prev.credits + d.creditReward,
            xp,
            level,
            discoveredIds: [...existing, d.id],
            stats: {
              ...prev.stats,
              totalCreditsEarned: prev.stats.totalCreditsEarned + d.creditReward,
            },
          };
        });
        showBanner(
          `PASSPORT DISCOVERY: ${d.title.toUpperCase()}`,
          `${d.district} · +${d.creditReward} CR · +${d.xpReward} XP`,
          'emerald',
        );
      },
      onStuntPayout: (credits: number, label: string, mult: number) => {
        commitSave((prev) => ({
          ...prev,
          credits: prev.credits + credits,
          stats: {
            ...prev.stats,
            totalCreditsEarned: prev.stats.totalCreditsEarned + credits,
            bestStuntCombo: Math.max(prev.stats.bestStuntCombo ?? 1, mult),
          },
        }));
        showBanner(
          `STUNT CHAIN BANKED ×${mult}`,
          `${label} · +${credits.toLocaleString()} CR`,
          'amber',
        );
      },
      onDispatchComplete: (title: string, credits: number, xpReward: number) => {
        commitSave((prev) => {
          const {xp, level} = SaveManager.applyXpGain(prev, xpReward);
          return {
            ...prev,
            credits: prev.credits + credits,
            xp,
            level,
            stats: {
              ...prev.stats,
              totalCreditsEarned: prev.stats.totalCreditsEarned + credits,
              dispatchesCompleted: (prev.stats.dispatchesCompleted ?? 0) + 1,
            },
          };
        });
        showBanner(
          `DISPATCH COMPLETE`,
          `${title} · +${credits} CR · +${xpReward} XP`,
          'orange',
        );
      },
      onGhostRecorded: (missionId: string, frames: GhostFrame[]) => {
        commitSave((prev) => ({
          ...prev,
          courseGhosts: {
            ...(prev.courseGhosts ?? {}),
            [missionId]: frames,
          },
        }));
      },
      onPhotoModeChange: (active: boolean) => {
        setPhotoMode(active);
      },
      onSmokeTrailChange: (mode: SmokeTrailMode) => {
        setSmokeTrailMode(mode);
      },
      onRingBoost: (hit: RingBoostHit) => {
        commitSave((prev) => ({
          ...prev,
          credits: prev.credits + hit.bonusCredits,
          stats: {
            ...prev.stats,
            totalCreditsEarned: prev.stats.totalCreditsEarned + hit.bonusCredits,
            ringsCleared: prev.stats.ringsCleared + 1,
          },
        }));
        showBanner(
          `SLIPSTREAM RING ×${hit.streak} · +${hit.bonusCredits} CR`,
          `${hit.ringName} · +45% Boost Surge`,
          'sky',
        );
      },
      onStadiumPenalty: () => {
        showBanner(
          'STADIUM PENALTY · PLEASE DO NOT INTERFERE',
          'Aurelia Grand Stadium pitch is restricted during live play',
          'rose',
        );
      },
    });

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave, showBanner]);

  // Gimbal-lock-free 3D Gravity-Vector Phone Tilt Steering (Z Fold 7 + All Android/iOS)
  useEffect(() => {
    if (!save.settings.tiltSteering || screen !== 'flight') {
      if (engineRef.current) {
        engineRef.current.tiltInput = {x: 0, y: 0};
      }
      tiltSmoothRef.current = {x: 0, y: 0};
      return;
    }

    const wrapDeg = (d: number) => {
      let r = ((d + 180) % 360 + 360) % 360 - 180;
      return r;
    };

    const getScreenAngle = (): number => {
      const a =
        window.screen?.orientation?.angle ??
        (typeof (window as unknown as {orientation?: number}).orientation === 'number'
          ? (window as unknown as {orientation: number}).orientation
          : 90);
      return ((a % 360) + 360) % 360;
    };

    const handleMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc || acc.x == null || acc.y == null || acc.z == null || !engineRef.current) return;

      const mag = Math.hypot(acc.x, acc.y, acc.z);
      if (mag < 2.5) return;

      // Normalize gravity vector
      const rawGx = acc.x / mag;
      const rawGy = acc.y / mag;
      const rawGz = acc.z / mag;

      const angle = getScreenAngle();

      // Map device axes into screen-space (rollRight, screenUp, screenOut) for ALL 4 angles (0, 90, 180, 270)
      let rollAxis = 0;
      let upAxis = 0;
      if (angle === 90) {
        rollAxis = rawGy;
        upAxis = rawGx;
      } else if (angle === 270) {
        rollAxis = -rawGy;
        upAxis = -rawGx;
      } else if (angle === 180) {
        rollAxis = rawGx;
        upAxis = -rawGy;
      } else {
        // angle === 0 (e.g., Z Fold unfolded natural landscape or portrait)
        rollAxis = -rawGx;
        upAxis = rawGy;
      }

      // Auto-detect Android (+9.8 up) vs iOS (-9.8 up) once at calibration
      if (!tiltNeutralRef.current) {
        const gSign = upAxis < -0.2 ? -1 : 1;
        const cRoll = Math.atan2(rollAxis * gSign, Math.hypot(upAxis * gSign, rawGz * gSign)) * (180 / Math.PI);
        const cPitch = Math.atan2(rawGz * gSign, upAxis * gSign) * (180 / Math.PI);
        tiltNeutralRef.current = {
          pitchDeg: cPitch,
          rollDeg: Math.max(-12, Math.min(12, cRoll)),
          gravitySign: gSign,
        };
        return;
      }

      const gSign = tiltNeutralRef.current.gravitySign;
      const rA = rollAxis * gSign;
      const uA = upAxis * gSign;
      const zA = rawGz * gSign;

      // Smooth continuous roll & pitch angles — ZERO 90° gimbal flip!
      const rollDeg = Math.atan2(rA, Math.hypot(uA, zA)) * (180 / Math.PI);
      const pitchDeg = Math.atan2(zA, uA) * (180 / Math.PI);

      const deltaRoll = wrapDeg(rollDeg - tiltNeutralRef.current.rollDeg);
      const deltaPitch = wrapDeg(pitchDeg - tiltNeutralRef.current.pitchDeg);

      const deadzoneDeg = 2.6;
      const steerEff =
        Math.abs(deltaRoll) < deadzoneDeg
          ? 0
          : deltaRoll - Math.sign(deltaRoll) * deadzoneDeg;
      const pitchEff =
        Math.abs(deltaPitch) < deadzoneDeg
          ? 0
          : deltaPitch - Math.sign(deltaPitch) * deadzoneDeg;

      const targetX = Math.max(-1, Math.min(1, steerEff / 24));
      // Invertible pitch sign: default matches inverted phone tilt (tilt away vs tilt toward)
      const pitchSign = saveRef.current.settings.invertTiltPitch ? 1 : -1;
      const targetY = Math.max(-1, Math.min(1, (pitchEff / 20) * pitchSign));

      const smooth = 0.28;
      tiltSmoothRef.current.x += (targetX - tiltSmoothRef.current.x) * smooth;
      tiltSmoothRef.current.y += (targetY - tiltSmoothRef.current.y) * smooth;

      engineRef.current.tiltInput.x = tiltSmoothRef.current.x;
      engineRef.current.tiltInput.y = tiltSmoothRef.current.y;
    };

    const handleOrientationReset = () => {
      // Automatically recenter if user rotates phone or folds/unfolds Z Fold
      tiltNeutralRef.current = null;
      tiltSmoothRef.current = {x: 0, y: 0};
    };

    window.addEventListener('devicemotion', handleMotion);
    window.addEventListener('orientationchange', handleOrientationReset);
    window.screen?.orientation?.addEventListener?.('change', handleOrientationReset);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.removeEventListener('orientationchange', handleOrientationReset);
      window.screen?.orientation?.removeEventListener?.('change', handleOrientationReset);
      if (engineRef.current) {
        engineRef.current.tiltInput = {x: 0, y: 0};
      }
    };
  }, [save.settings.tiltSteering, screen]);

  // Periodically sync rotating FM radio track title AND live VHF TAC-SCANNER transcripts during flight
  useEffect(() => {
    if (screen !== 'flight') return;
    const syncComms = () => {
      if (engineRef.current) {
        setRadioNowPlaying(engineRef.current.audio.radio.getNowPlaying());
        setScannerStatus(engineRef.current.audio.radio.getScannerStatus());
      }
    };
    syncComms();
    const id = window.setInterval(syncComms, 800);
    return () => window.clearInterval(id);
  }, [screen, save.settings.radioStation, save.selectedAircraftId]);

  // Android native lifecycle & hardware back button bridge
  useEffect(() => {
    window.SkylineGameHooks = {
      onBackPressed: () => {
        if (showMilitaryUnlockSplashRef.current) {
          setShowMilitaryUnlockSplash(false);
          return true;
        }
        if (showPassportModalRef.current) {
          setShowPassportModal(false);
          return true;
        }
        if (showDailyModalRef.current) {
          setShowDailyModal(false);
          return true;
        }
        const cur = screenRef.current;
        if (cur === 'flight') {
          if (photoModeRef.current) {
            engineRef.current?.setPhotoMode(false);
            return true;
          }
          if (mapExpandedRef.current) {
            setMapExpanded(false);
            return true;
          }
          engineRef.current?.setPaused(true);
          setScreen('pause');
          return true;
        }
        if (cur === 'pause') {
          engineRef.current?.setPaused(false);
          setScreen('flight');
          return true;
        }
        if (cur !== 'main_menu' && cur !== 'splash') {
          engineRef.current?.setSceneMode('menu');
          setScreen('main_menu');
          return true;
        }
        return false; // Let Android close app from main menu
      },
      onAppPause: () => {
        engineRef.current?.audio.suspend();
        engineRef.current?.haptics.cancel();
        if (screenRef.current === 'flight') {
          engineRef.current?.setPaused(true);
          setScreen('pause');
        }
      },
      onAppResume: () => {
        engineRef.current?.audio.resume();
      },
    };

    const handleKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }
      if (screenRef.current === 'flight') {
        if (e.code === 'KeyP') {
          engineRef.current?.setPhotoMode(!photoModeRef.current);
          return;
        }
        if (photoModeRef.current) {
          if (e.code === 'Escape') {
            engineRef.current?.setPhotoMode(false);
          }
          return;
        }
        if (e.code === 'KeyC') {
          const next = engineRef.current?.cycleCameraMode();
          if (next) setCameraMode(next);
        } else if (e.code === 'KeyG') {
          if (engineRef.current?.dropRescueFlare()) {
            return;
          }
          const nextW = engineRef.current?.cycleWeatherLive();
          if (nextW) {
            commitSave((prev) => ({
              ...prev,
              settings: {...prev.settings, weatherMode: nextW},
            }));
          }
        } else if (e.code === 'KeyR') {
          const curSpec = AIRCRAFT_CATALOG.find(
            (a) => a.id === saveRef.current.selectedAircraftId,
          );
          if (curSpec?.scannerOnlyRadio) {
            handleCycleScannerChannel();
          } else {
            handleCycleRadioStation();
          }
        } else if (e.code === 'KeyM') {
          setMapExpanded((prev) => !prev);
        } else if (e.code === 'KeyT') {
          void handleToggleTiltSteering();
        } else if (e.code === 'Escape') {
          if (showPassportModalRef.current) {
            setShowPassportModal(false);
          } else if (mapExpandedRef.current) {
            setMapExpanded(false);
          } else {
            engineRef.current?.setPaused(true);
            setScreen('pause');
          }
        }
      } else if (screenRef.current === 'pause' && e.code === 'Escape') {
        engineRef.current?.setPaused(false);
        setScreen('flight');
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [commitSave, handleCycleRadioStation, handleCycleScannerChannel, handleToggleTiltSteering]);

  const navigateTo = useCallback((next: ScreenId) => {
    engineRef.current?.audio.playUiClick();
    setShowSettingsModal(false);
    if (next === 'garage' || next === 'aircraft_select' || next === 'upgrades') {
      engineRef.current?.setSceneMode('garage');
      engineRef.current?.setGaragePanelOpen(true);
      // Ensure currently equipped craft is loaded when entering showroom
      const curId = saveRef.current.selectedAircraftId;
      engineRef.current?.previewAircraftInGarage(curId, saveRef.current.customizations[curId]);
    } else if (next === 'main_menu' || next === 'mission_select' || next === 'progression') {
      const curId = saveRef.current.selectedAircraftId;
      engineRef.current?.previewAircraftInGarage(curId, saveRef.current.customizations[curId]);
      engineRef.current?.setSceneMode('menu');
    }
    setScreen(next);
  }, []);

  const handleLaunchMission = useCallback((mission: MissionDefinition) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiConfirm();
    setActiveMission(mission);
    setMissionResult(null);
    setMapExpanded(false);
    setCameraMode('chase');
    engineRef.current?.setCameraMode('chase');
    engineRef.current?.startMission(mission);
    setScreen('flight');
  }, []);

  const handleQuickFreeFlight = useCallback(() => {
    const free = MISSIONS.find((m) => m.type === 'free_flight') ?? MISSIONS[MISSIONS.length - 1];
    handleLaunchMission({...free, timeOfDay: saveRef.current.settings.timeOfDay});
  }, [handleLaunchMission]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      commitSave((prev) => ({
        ...prev,
        settings: {...prev.settings, ...patch},
      }));
      if (patch.timeOfDay) {
        engineRef.current?.setTimeOfDayLive(patch.timeOfDay);
      }
      if (patch.weatherMode) {
        engineRef.current?.setWeatherMode(patch.weatherMode);
      }
    },
    [commitSave],
  );

  const handleSelectOrBuyAircraft = useCallback(
    (aircraftId: string) => {
      const spec = AIRCRAFT_CATALOG.find((a) => a.id === aircraftId);
      if (!spec) return;
      const owned = saveRef.current.ownedAircraftIds.includes(aircraftId);

      if (owned) {
        engineRef.current?.audio.playUiConfirm();
        commitSave((prev) => ({...prev, selectedAircraftId: aircraftId}));
        return;
      }

      // Secret military VTOL can ONLY be assembled via the 7-day collector drops
      if (spec.unlockMethod === 'daily_7day') {
        return;
      }

      if (saveRef.current.level < spec.unlockLevel || saveRef.current.credits < spec.price) {
        return;
      }

      engineRef.current?.audio.playUiConfirm();
      commitSave((prev) => ({
        ...prev,
        credits: prev.credits - spec.price,
        ownedAircraftIds: [...prev.ownedAircraftIds, aircraftId],
        selectedAircraftId: aircraftId,
      }));
    },
    [commitSave],
  );

  const handleOpenDailyRewards = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setJustClaimedDaily(null);
    setJustUnlockedSecret(false);
    setShowDailyModal(true);
  }, []);

  const handleClaimDaily = useCallback(() => {
    const outcome = SaveManager.claimDailyReward(saveRef.current);
    if (!outcome.claimedDay) return;
    engineRef.current?.audio.unlock();
    if (!outcome.unlockedSecretCraft) {
      engineRef.current?.audio.playUiConfirm();
    }
    commitSave(() => outcome.updatedSave);
    setJustClaimedDaily(outcome.claimedDay);
    setJustUnlockedSecret(outcome.unlockedSecretCraft);
    if (outcome.unlockedSecretCraft) {
      // Launch the full-screen Congratulations reveal video immediately on Day 7 assembly
      setShowDailyModal(false);
      setShowMilitaryUnlockSplash(true);
    }
  }, [commitSave]);

  const handleInspectSecretCraft = useCallback(() => {
    engineRef.current?.audio.playUiConfirm();
    setShowMilitaryUnlockSplash(false);
    setShowDailyModal(false);
    if (saveRef.current.ownedAircraftIds.includes(SECRET_MILITARY_AIRCRAFT_ID)) {
      commitSave((prev) => ({...prev, selectedAircraftId: SECRET_MILITARY_AIRCRAFT_ID}));
      engineRef.current?.previewAircraftInGarage(
        SECRET_MILITARY_AIRCRAFT_ID,
        saveRef.current.customizations[SECRET_MILITARY_AIRCRAFT_ID],
      );
      engineRef.current?.setSceneMode('garage');
      engineRef.current?.setGaragePanelOpen(true);
      setScreen('garage');
    }
  }, [commitSave]);

  const handleApplyCustomization = useCallback(
    (patch: Partial<AircraftCustomization>, cost: number) => {
      if (cost > saveRef.current.credits) return;
      engineRef.current?.audio.playUiConfirm();
      commitSave((prev) => {
        const id = prev.selectedAircraftId;
        return {
          ...prev,
          credits: prev.credits - cost,
          customizations: {
            ...prev.customizations,
            [id]: {...prev.customizations[id], ...patch},
          },
        };
      });
    },
    [commitSave],
  );

  const handlePurchaseUpgrade = useCallback(
    (key: UpgradeKey, cost: number) => {
      if (cost > saveRef.current.credits) return;
      engineRef.current?.audio.playUiConfirm();
      commitSave((prev) => {
        const id = prev.selectedAircraftId;
        const curLevels = prev.upgrades[id];
        return {
          ...prev,
          credits: prev.credits - cost,
          upgrades: {
            ...prev.upgrades,
            [id]: {
              ...curLevels,
              [key]: Math.min(5, (curLevels[key] ?? 0) + 1),
            },
          },
        };
      });
    },
    [commitSave],
  );

  const handleUpdateTouchInput = useCallback((patch: Partial<FlightControlsInput>) => {
    if (!engineRef.current) return;
    Object.assign(engineRef.current.touchInput, patch);
  }, []);

  const handleActivateGodMode = useCallback(() => {
    engineRef.current?.audio.unlock();
    commitSave((prev) => SaveManager.applyGodMode(prev));
    engineRef.current?.audio.playGodmodeUnlocked();
    engineRef.current?.haptics.playGodModeUnlocked();
  }, [commitSave]);

  const handleAccessDenied = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playAccessDeniedAlarm();
    engineRef.current?.haptics.playAccessDenied();
  }, []);

  const handleCapturePhoto = useCallback(() => {
    const dataUrl = engineRef.current?.capturePhotoDataUrl();
    if (!dataUrl) return;
    try {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `skyline-zero-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      // ignore on restricted WebViews
    }
    showBanner('PHOTO CAPTURED', 'High-res PNG saved from Drone Studio', 'sky');
  }, [showBanner]);

  // Check for live updates automatically when the game loads
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const latest = await fetchLatestManifest();
      if (cancelled) return;
      setUpdateManifest(latest);
      let current = '2.3.0';
      try {
        current = window.localStorage.getItem(INSTALLED_VERSION_KEY) || '2.3.0';
      } catch {
        current = '2.3.0';
      }
      if (latest.version !== current) {
        if (introFinishedRef.current) {
          setUpdateStage('prompt');
          engineRef.current?.audio.playUpdateAvailableChime();
        } else {
          pendingStartupUpdateRef.current = true;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSplashIntroComplete = useCallback(() => {
    introFinishedRef.current = true;
    if (pendingStartupUpdateRef.current) {
      pendingStartupUpdateRef.current = false;
      setUpdateStage('prompt');
      engineRef.current?.audio.playUpdateAvailableChime();
    }
  }, []);

  const handleManualCheckUpdates = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiClick();
    setShowSettingsModal(false);
    void (async () => {
      const latest = await fetchLatestManifest();
      setUpdateManifest(latest);
      setUpdateStage('prompt');
      engineRef.current?.audio.playUpdateAvailableChime();
    })();
  }, []);

  const handleAcceptUpdate = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiConfirm();
    engineRef.current?.haptics.playCheckpoint();
    setUpdateStage('updating');
  }, []);

  const handleUpdateProgressMilestone = useCallback((pct: number) => {
    engineRef.current?.audio.playUpdateProgressTick(pct);
  }, []);

  const handleUpdateLoaded = useCallback(() => {
    try {
      window.localStorage.setItem(INSTALLED_VERSION_KEY, updateManifest.version);
    } catch {
      // ignore storage restrictions
    }
    setInstalledVersion(updateManifest.version);
    engineRef.current?.audio.playUpdateCompleteFanfare();
    engineRef.current?.haptics.playLiftoff();

    // Refresh the active game view cleanly into the freshly polished hangar menu
    engineRef.current?.setPaused(false);
    engineRef.current?.syncSave(saveRef.current);
    engineRef.current?.setSceneMode('menu');
    setShowSettingsModal(false);
    setScreen('main_menu');

    // Launch the squeaky-clean pampering refresh sweep + signature polish SFX!
    setUpdateStage('pampering');
    window.setTimeout(() => {
      engineRef.current?.audio.playSqueakyCleanSweep();
    }, 110);
  }, [updateManifest.version]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070A0F]">
      {/* Isolated WebGL Canvas Container — Mounted Once */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Screen 1: Splash Screen */}
      {screen === 'splash' && (
        <SplashScreen
          onIntroComplete={handleSplashIntroComplete}
          onEnter={() => {
            engineRef.current?.audio.unlock();
            engineRef.current?.audio.playUiConfirm();
            setScreen('main_menu');
          }}
        />
      )}

      {/* Screen 2: Main Menu */}
      {screen === 'main_menu' && (
        <MainMenu
          save={save}
          onNavigate={(next) => {
            if (next === 'mission_select') setMissionSelectTab('all');
            navigateTo(next);
          }}
          onOpenObstacleChallenges={() => {
            setMissionSelectTab('obstacle');
            navigateTo('mission_select');
          }}
          onOpenDailyRewards={handleOpenDailyRewards}
          onOpenPassport={() => {
            engineRef.current?.audio.playUiClick();
            setShowPassportModal(true);
          }}
          onQuickFreeFlight={handleQuickFreeFlight}
          onChangeTimeOfDay={(tod: TimeOfDay) =>
            handleUpdateSettings({timeOfDay: tod, dynamicTimeCycle: false})
          }
          onToggleDynamicCycle={() => {
            engineRef.current?.audio.playUiClick();
            handleUpdateSettings({dynamicTimeCycle: !saveRef.current.settings.dynamicTimeCycle});
          }}
          onChangeWeatherMode={(mode: WeatherMode) => handleUpdateSettings({weatherMode: mode})}
          onOpenSettings={() => {
            engineRef.current?.audio.playUiClick();
            setShowSettingsModal(true);
          }}
        />
      )}

      {/* Screen 3: Aircraft Selection */}
      {screen === 'aircraft_select' && (
        <AircraftSelectScreen
          save={save}
          onBack={() => navigateTo('main_menu')}
          onPreviewCraft={(id) => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.previewAircraftInGarage(id, save.customizations[id]);
          }}
          onSelectOrBuy={handleSelectOrBuyAircraft}
          onOpenDailyRewards={handleOpenDailyRewards}
          onOpenGarage={() => navigateTo('garage')}
          onOpenUpgrades={() => navigateTo('upgrades')}
          onDragOrbit={(dx, dy) => engineRef.current?.rotateGarageCamera(dx, dy)}
          onDragState={(active) => engineRef.current?.setGarageDragging(active)}
          onPanelOpenChange={(open) => engineRef.current?.setGaragePanelOpen(open)}
        />
      )}

      {/* Screen 4: Mission Selection */}
      {screen === 'mission_select' && (
        <MissionSelectScreen
          save={save}
          initialTab={missionSelectTab}
          onBack={() => navigateTo('main_menu')}
          onLaunchMission={handleLaunchMission}
        />
      )}

      {/* Screen 5: In-Flight HUD */}
      {screen === 'flight' && (
        <FlightHud
          telemetry={telemetry}
          cameraMode={cameraMode}
          photoMode={photoMode}
          timeOfDay={save.settings.timeOfDay}
          dynamicTimeCycle={save.settings.dynamicTimeCycle}
          showFps={save.settings.showFps}
          invertPitch={save.settings.invertPitch}
          tiltSteering={save.settings.tiltSteering}
          invertTiltPitch={save.settings.invertTiltPitch}
          tiltNotice={tiltNotice}
          radioStation={save.settings.radioStation}
          radioNowPlaying={radioNowPlaying}
          scannerOnlyRadio={isMilitaryScannerCraft}
          scannerStatus={scannerStatus}
          mapExpanded={mapExpanded}
          onToggleMap={() => {
            engineRef.current?.audio.playUiClick();
            setMapExpanded((prev) => !prev);
          }}
          onTogglePhotoMode={() => {
            engineRef.current?.setPhotoMode(!photoModeRef.current);
          }}
          onRotatePhoto={(dx, dy) => engineRef.current?.rotatePhotoCamera(dx, dy)}
          onZoomPhoto={(delta) => engineRef.current?.zoomPhotoCamera(delta)}
          onSetPhotoFov={(fov) => engineRef.current?.setPhotoFov(fov)}
          onChangePhotoTod={(tod) =>
            handleUpdateSettings({timeOfDay: tod, dynamicTimeCycle: false})
          }
          onCapturePhoto={handleCapturePhoto}
          onOpenPassport={() => {
            engineRef.current?.audio.playUiClick();
            setShowPassportModal(true);
          }}
          onTriggerDispatch={() => {
            engineRef.current?.triggerNextDispatch();
          }}
          onDropRescueFlare={() => {
            engineRef.current?.dropRescueFlare();
          }}
          onToggleDynamicCycle={() => {
            engineRef.current?.audio.playUiClick();
            handleUpdateSettings({dynamicTimeCycle: !saveRef.current.settings.dynamicTimeCycle});
          }}
          onToggleTiltSteering={() => {
            void handleToggleTiltSteering();
          }}
          onRecenterTilt={handleRecenterTilt}
          onToggleInvertTiltPitch={() => {
            engineRef.current?.audio.playUiClick();
            handleUpdateSettings({invertTiltPitch: !saveRef.current.settings.invertTiltPitch});
          }}
          onSelectRadioStation={handleSelectRadioStation}
          onCycleRadioStation={handleCycleRadioStation}
          onSelectScannerChannel={handleSelectScannerChannel}
          onCycleScannerChannel={handleCycleScannerChannel}
          onUpdateInput={handleUpdateTouchInput}
          onTriggerManeuver={(type) => {
            engineRef.current?.triggerAerobaticManeuver(type);
          }}
          onCycleCamera={() => {
            const next = engineRef.current?.cycleCameraMode();
            if (next) setCameraMode(next);
          }}
          onCycleWeather={() => {
            const nextW = engineRef.current?.cycleWeatherLive();
            if (nextW) {
              handleUpdateSettings({weatherMode: nextW});
            }
          }}
          smokeTrailMode={smokeTrailMode}
          onCycleSmokeTrail={() => {
            const next = engineRef.current?.cycleSmokeTrail();
            if (next) setSmokeTrailMode(next);
          }}
          onLaunchFireworks={() => {
            engineRef.current?.launchFireworks();
          }}
          onToggleLandingAssist={() => {
            if (!engineRef.current) return;
            engineRef.current.touchInput.landingAssist = !engineRef.current.touchInput.landingAssist;
            engineRef.current.audio.playUiClick();
          }}
          onActivateGodMode={handleActivateGodMode}
          onAccessDenied={handleAccessDenied}
          onPause={() => {
            engineRef.current?.audio.playUiClick();
            setMapExpanded(false);
            engineRef.current?.setPaused(true);
            setScreen('pause');
          }}
        />
      )}

      {/* Screen 6: Pause Menu (In-Flight) OR Main Menu Settings */}
      {(screen === 'pause' || showSettingsModal) && (
        <PauseMenu
          isInFlight={screen === 'pause'}
          scannerOnlyRadio={isMilitaryScannerCraft}
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onToggleTiltSteering={() => {
            void handleToggleTiltSteering();
          }}
          onSelectRadioStation={handleSelectRadioStation}
          onResume={() => {
            engineRef.current?.audio.playUiClick();
            if (screen === 'pause') {
              engineRef.current?.setPaused(false);
              setScreen('flight');
            } else {
              setShowSettingsModal(false);
            }
          }}
          onRestartMission={
            activeMission
              ? () => handleLaunchMission(activeMission)
              : handleQuickFreeFlight
          }
          onExitToMenu={() => {
            setMapExpanded(false);
            engineRef.current?.setPaused(false);
            engineRef.current?.setSceneMode('menu');
            setScreen('main_menu');
          }}
          installedVersion={installedVersion}
          onCheckUpdates={handleManualCheckUpdates}
        />
      )}

      {/* Screen 7: Mission Completion */}
      {screen === 'mission_complete' && missionResult && (
        <MissionCompleteScreen
          result={missionResult}
          highScores={save.challengeHighScores?.[missionResult.missionId] ?? []}
          onRetry={() => {
            if (activeMission) handleLaunchMission(activeMission);
            else handleQuickFreeFlight();
          }}
          onMissionSelect={() => {
            engineRef.current?.setPaused(false);
            setMissionSelectTab(
              missionResult.missionType === 'obstacle_challenge' ? 'obstacle' : 'all',
            );
            navigateTo('mission_select');
          }}
          onReturnHangar={() => {
            engineRef.current?.setPaused(false);
            navigateTo('main_menu');
          }}
        />
      )}

      {/* Screen 8: 3D Aircraft Garage */}
      {screen === 'garage' && (
        <GarageScreen
          save={save}
          onBack={() => navigateTo('main_menu')}
          onOpenUpgrades={() => navigateTo('upgrades')}
          onApplyCustomization={handleApplyCustomization}
          onDragOrbit={(dx, dy) => engineRef.current?.rotateGarageCamera(dx, dy)}
          onZoomOrbit={(d) => engineRef.current?.zoomGarageCamera(d)}
          onDragState={(active) => engineRef.current?.setGarageDragging(active)}
          onPanelOpenChange={(open) => engineRef.current?.setGaragePanelOpen(open)}
        />
      )}

      {/* Screen 9: Upgrade Shop */}
      {screen === 'upgrades' && (
        <UpgradeShopScreen
          save={save}
          onBack={() => navigateTo('main_menu')}
          onPurchaseUpgrade={handlePurchaseUpgrade}
          onDragOrbit={(dx, dy) => engineRef.current?.rotateGarageCamera(dx, dy)}
          onDragState={(active) => engineRef.current?.setGarageDragging(active)}
          onPanelOpenChange={(open) => engineRef.current?.setGaragePanelOpen(open)}
        />
      )}

      {/* Screen 10: Player Progression */}
      {screen === 'progression' && (
        <ProgressionScreen
          save={save}
          onBack={() => navigateTo('main_menu')}
          onRenameCallsign={(callsign) => {
            engineRef.current?.audio.playUiConfirm();
            commitSave((prev) => ({...prev, callsign}));
          }}
          onResetProgress={() => {
            const fresh = SaveManager.reset();
            setSave(fresh);
            engineRef.current?.syncSave(fresh);
          }}
        />
      )}

      {/* 7-Day Classified Supply Drops & Secret Military VTOL Assembly Modal */}
      {showDailyModal && (
        <DailyRewardsModal
          save={save}
          justClaimed={justClaimedDaily}
          justUnlockedSecret={justUnlockedSecret}
          onClaimToday={handleClaimDaily}
          onInspectSecretCraft={handleInspectSecretCraft}
          onReplayUnlockSplash={() => {
            engineRef.current?.audio.playUiClick();
            setShowDailyModal(false);
            setShowMilitaryUnlockSplash(true);
          }}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            setShowDailyModal(false);
          }}
        />
      )}

      {/* Pilot's Passport Discoveries & Easter Eggs Modal */}
      {showPassportModal && (
        <PilotsPassportModal
          discoveredIds={save.discoveredIds ?? []}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            setShowPassportModal(false);
          }}
        />
      )}

      {/* Non-blocking Celebration Banner for Discoveries, Stunts, Dispatches & Photos */}
      {celebrationBanner && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4">
          <div
            className={`rounded-xl border px-4 py-2.5 shadow-2xl text-center bg-[#070E1B]/95 ${
              celebrationBanner.accent === 'emerald'
                ? 'border-emerald-400/70'
                : celebrationBanner.accent === 'amber'
                  ? 'border-amber-400/70'
                  : celebrationBanner.accent === 'orange'
                    ? 'border-orange-400/70'
                    : celebrationBanner.accent === 'rose'
                      ? 'border-rose-500/80 shadow-[0_0_28px_rgba(244,63,94,0.35)]'
                      : 'border-sky-400/70'
            }`}
          >
            <div
              className={`font-display text-xs font-bold tracking-wider ${
                celebrationBanner.accent === 'emerald'
                  ? 'text-emerald-300'
                  : celebrationBanner.accent === 'amber'
                    ? 'text-amber-300'
                    : celebrationBanner.accent === 'orange'
                      ? 'text-orange-300'
                      : celebrationBanner.accent === 'rose'
                        ? 'text-rose-400'
                        : 'text-sky-300'
              }`}
            >
              {celebrationBanner.title}
            </div>
            <div className="text-[11px] text-slate-200 mt-0.5">{celebrationBanner.subtitle}</div>
          </div>
        </div>
      )}

      {/* Full-Screen Congratulations Splash Video when SPECTRE-X9 Phantom Unlocks */}
      {showMilitaryUnlockSplash && (
        <MilitaryUnlockSplash
          onInspectCraft={handleInspectSecretCraft}
          onDismiss={() => {
            engineRef.current?.audio.playUiClick();
            setShowMilitaryUnlockSplash(false);
          }}
        />
      )}

      {/* Interactive Update Request, Full-Screen Update Splash & Squeaky-Clean Pampering Wipe */}
      <UpdateManagerOverlay
        stage={updateStage}
        manifest={updateManifest}
        currentVersion={installedVersion}
        onAcceptUpdate={handleAcceptUpdate}
        onDismissPrompt={() => {
          engineRef.current?.audio.playUiClick();
          setUpdateStage('idle');
        }}
        onProgressMilestone={handleUpdateProgressMilestone}
        onUpdateLoaded={handleUpdateLoaded}
        onPamperComplete={() => setUpdateStage('idle')}
      />
    </div>
  );
}
