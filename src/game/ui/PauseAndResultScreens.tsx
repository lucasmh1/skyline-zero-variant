import React, {useState} from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Home,
  Play,
  Radio,
  RotateCcw,
  Shield,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {RADIO_STATIONS} from '../audio/RadioEngine';
import {
  AIRCRAFT_CATALOG,
  DISCOVERY_CATALOG,
  getPilotRankTitle,
  getXpForLevel,
  MISSIONS,
  PILOT_RANKS,
} from '../data/catalog';
import type {
  ChallengeHighScoreEntry,
  ChaseDistance,
  ControlsMode,
  GameSettings,
  GraphicsQuality,
  MissionResult,
  PlayerSaveData,
  RadioStationId,
  TimeOfDay,
  WeatherMode,
} from '../types';
import {CheckUpdatesButton} from './UpdateManagerOverlay';

/* ============================================================================
 * SCREEN 6: PAUSE & SETTINGS MENU
 * ============================================================================ */
interface PauseMenuProps {
  isInFlight: boolean;
  scannerOnlyRadio?: boolean;
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onToggleTiltSteering?: () => void;
  onSelectRadioStation?: (station: RadioStationId) => void;
  onResume: () => void;
  onRestartMission?: () => void;
  onExitToMenu?: () => void;
  installedVersion?: string;
  onCheckUpdates?: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  isInFlight,
  scannerOnlyRadio = false,
  settings,
  onUpdateSettings,
  onToggleTiltSteering,
  onSelectRadioStation,
  onResume,
  onRestartMission,
  onExitToMenu,
  installedVersion = '2.4.0',
  onCheckUpdates,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#05080E]/88 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto skyline-scroll bg-[#0B1019] border border-white/12 rounded-xl p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isInFlight ? 'Flight Paused' : 'System Settings'}
            </h2>
            <p className="text-xs text-slate-400">
              Performance, touchscreen controls, camera, and audio preferences
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isInFlight ? 'Resume Flight' : 'Done'}</span>
          </button>
        </div>

        {/* Settings Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Graphics Quality */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Graphics Quality (Android FPS Target)
            </div>
            <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-lg">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({graphicsQuality: q})}
                  className={`min-h-[38px] rounded-md text-xs font-medium capitalize cursor-pointer ${
                    settings.graphicsQuality === q
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Flight Controls Mode */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Flight Assist Mode</div>
            <div className="grid grid-cols-2 gap-1 bg-white/5 p-1 rounded-lg">
              {(
                [
                  ['beginner', 'Beginner (Stabilized)'],
                  ['pro', 'Pro (Full Bank)'],
                ] as [ControlsMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateSettings({controlsMode: m})}
                  className={`min-h-[38px] rounded-md text-xs font-medium cursor-pointer ${
                    settings.controlsMode === m
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chase Camera Distance */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Chase Camera Distance</div>
            <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-lg">
              {(['near', 'medium', 'far'] as ChaseDistance[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdateSettings({chaseDistance: d})}
                  className={`min-h-[38px] rounded-md text-xs font-medium capitalize cursor-pointer ${
                    settings.chaseDistance === d
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2">
              <span>Atmosphere Lighting</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({dynamicTimeCycle: !settings.dynamicTimeCycle})
                }
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                  settings.dynamicTimeCycle
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/8 text-slate-300 hover:bg-white/14'
                }`}
              >
                {settings.dynamicTimeCycle ? 'Live Cycle: ON' : 'Live Cycle: OFF'}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1 bg-white/5 p-1 rounded-lg">
              {(['dawn', 'day', 'sunset', 'night'] as TimeOfDay[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdateSettings({timeOfDay: t, dynamicTimeCycle: false})}
                  className={`min-h-[38px] rounded-md text-xs font-medium capitalize cursor-pointer ${
                    !settings.dynamicTimeCycle && settings.timeOfDay === t
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Weather Conditions */}
          <div className="sm:col-span-2">
            <div className="text-xs font-medium text-slate-300 mb-2">
              Weather System (Affects Visibility & Flight Efficiency)
            </div>
            <div className="grid grid-cols-4 gap-1 bg-white/5 p-1 rounded-lg">
              {(
                [
                  ['auto', 'Dynamic Auto'],
                  ['clear', 'Clear Skies'],
                  ['light_rain', 'Light Rain'],
                  ['overcast_fog', 'Overcast Fog'],
                ] as [WeatherMode, string][]
              ).map(([w, label]) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onUpdateSettings({weatherMode: w})}
                  className={`min-h-[38px] rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                    settings.weatherMode === w
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {/* Phone Axis / Tilt Steering Controls */}
          <div className="sm:col-span-2 bg-white/4 border border-white/10 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Smartphone
                className={`w-4 h-4 shrink-0 ${
                  settings.tiltSteering ? 'text-sky-400' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-semibold text-white">
                  Phone Axis Tilt Steering
                </div>
                <div className="text-[11px] text-slate-400">
                  Tilt your phone in landscape to steer & pitch alongside the virtual stick
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex flex-col gap-0.5 w-28">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Sensitivity</span>
                  <span className="font-mono-num text-slate-200">
                    {settings.tiltSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.05}
                  value={settings.tiltSensitivity}
                  onChange={(e) => onUpdateSettings({tiltSensitivity: Number(e.target.value)})}
                  className="accent-sky-400 cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  onToggleTiltSteering
                    ? onToggleTiltSteering()
                    : onUpdateSettings({tiltSteering: !settings.tiltSteering})
                }
                aria-label="Toggle Phone Axis Tilt Steering"
                className={`relative inline-flex items-center w-12 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                  settings.tiltSteering ? 'bg-sky-400' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.tiltSteering ? 'translate-x-6' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Aurelia FM Cabin Radio Station Picker (Disabled on SPECTRE-X9 Phantom) */}
          <div className="sm:col-span-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-2">
              {scannerOnlyRadio ? (
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Radio className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span>
                {scannerOnlyRadio
                  ? 'Military Encrypted TAC-SCANNER (Commercial FM Disabled)'
                  : 'Aurelia FM Cabin Radio (7 Curated Stations)'}
              </span>
            </div>
            {scannerOnlyRadio ? (
              <div className="bg-emerald-950/50 border border-emerald-400/35 rounded-lg px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed">
                <strong>SPECTRE-X9 Phantom Active:</strong> Commercial FM music stations are
                hardware-disabled on this military VTOL. Use the cockpit <strong>CH</strong>{' '}
                selector or press <strong>R</strong> to cycle Police, Carrier ATC, and Sierra Radar
                VHF scanner channels.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-white/5 p-1 rounded-lg">
                {RADIO_STATIONS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      onSelectRadioStation
                        ? onSelectRadioStation(st.id)
                        : onUpdateSettings({radioStation: st.id})
                    }
                    className={`min-h-[42px] px-2 py-1 rounded-md text-left cursor-pointer transition-colors ${
                      settings.radioStation === st.id
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/6'
                    }`}
                  >
                    <div className="text-[11px] font-bold leading-tight truncate">{st.name}</div>
                    <div
                      className={`text-[10px] leading-tight ${
                        settings.radioStation === st.id ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {st.vibe} · {st.frequency}
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onSelectRadioStation
                      ? onSelectRadioStation('off')
                      : onUpdateSettings({radioStation: 'off'})
                  }
                  className={`min-h-[42px] px-2 py-1 rounded-md text-left cursor-pointer transition-colors ${
                    settings.radioStation === 'off'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/6'
                  }`}
                >
                  <div className="text-[11px] font-bold leading-tight">Radio Off</div>
                  <div
                    className={`text-[10px] leading-tight ${
                      settings.radioStation === 'off' ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    Engine Audio Only
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Audio Controls */}
        <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Audio, Radio & Engine Mix</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({muted: !settings.muted})}
              className="min-h-[36px] px-3 rounded-lg bg-white/6 hover:bg-white/12 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{settings.muted ? 'Unmute Audio' : 'Mute Audio'}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ['masterVolume', 'Master'],
                ['engineVolume', 'Engine & Wind'],
                ['radioVolume', 'Cabin Radio'],
                ['sfxVolume', 'UI & SFX'],
              ] as ['masterVolume' | 'engineVolume' | 'radioVolume' | 'sfxVolume', string][]
            ).map(([field, label]) => (
              <label key={field} className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{label}</span>
                  <span className="font-mono-num text-slate-200">
                    {Math.round(settings[field] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[field]}
                  onChange={(e) => onUpdateSettings({[field]: Number(e.target.value)})}
                  className="accent-sky-400 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.invertPitch}
                onChange={(e) => onUpdateSettings({invertPitch: e.target.checked})}
                className="accent-sky-400"
              />
              <span>Invert Stick Pitch (Pull Down to Climb)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.invertTiltPitch}
                onChange={(e) => onUpdateSettings({invertTiltPitch: e.target.checked})}
                className="accent-sky-400"
              />
              <span>Invert Phone Tilt Up / Down</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.hapticsEnabled ?? true}
                onChange={(e) => onUpdateSettings({hapticsEnabled: e.target.checked})}
                className="accent-sky-400"
              />
              <span>Tactile Haptics (Liftoff, Landing &amp; Boost)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showFps}
                onChange={(e) => onUpdateSettings({showFps: e.target.checked})}
                className="accent-sky-400"
              />
              <span>Show FPS Counter</span>
            </label>
          </div>
        </div>

        {/* System Update Check (Main Menu Settings) */}
        {!isInFlight && onCheckUpdates && (
          <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-200">Software Updates</div>
              <div className="text-[11px] text-slate-400">
                Installed version v{installedVersion} · Automatic check enabled on startup
              </div>
            </div>
            <CheckUpdatesButton version={installedVersion} onCheckNow={onCheckUpdates} />
          </div>
        )}

        {/* Flight Actions */}
        {isInFlight && (
          <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-end gap-2.5">
            {onRestartMission && (
              <button
                type="button"
                onClick={onRestartMission}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart Flight</span>
              </button>
            )}
            {onExitToMenu && (
              <button
                type="button"
                onClick={onExitToMenu}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-white/6 hover:bg-red-500/20 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Hangar</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 7: MISSION COMPLETION SCREEN
 * ============================================================================ */
interface MissionCompleteProps {
  result: MissionResult;
  highScores?: ChallengeHighScoreEntry[];
  onRetry: () => void;
  onMissionSelect: () => void;
  onReturnHangar: () => void;
}

export const MissionCompleteScreen: React.FC<MissionCompleteProps> = ({
  result,
  highScores = [],
  onRetry,
  onMissionSelect,
  onReturnHangar,
}) => {
  const isObstacle = result.missionType === 'obstacle_challenge';

  return (
    <div className="fixed inset-0 z-40 bg-[#05080E]/90 flex items-center justify-center p-4">
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto skyline-scroll bg-[#0B1019] border border-white/12 rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            {result.success ? (
              isObstacle ? (
                <Trophy className="w-8 h-8 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-sky-400 shrink-0" />
              )
            ) : (
              <XCircle className="w-8 h-8 text-red-400 shrink-0" />
            )}
            <div>
              <div
                className={`text-xs font-semibold ${
                  isObstacle && result.success ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                {result.success
                  ? isObstacle
                    ? 'Obstacle Run Complete'
                    : 'Mission Complete'
                  : 'Run Failed'}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                {result.missionTitle}
              </h2>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400">Grade</div>
            <div
              className={`font-display text-4xl font-bold leading-none ${
                result.success
                  ? isObstacle
                    ? 'text-amber-400'
                    : 'text-sky-400'
                  : 'text-red-400'
              }`}
            >
              {result.grade}
            </div>
          </div>
        </div>

        {/* New Local High Score / Best Time Celebration Banner */}
        {result.success && (result.isNewHighScore || result.isNewBestTime || result.leaderboardRank) && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500/14 border border-amber-400/45 rounded-lg px-4 py-2 text-xs text-amber-200">
            <span className="font-display font-bold tracking-wider flex items-center gap-1.5 text-amber-300">
              <Trophy className="w-4 h-4" />
              <span>
                {result.isNewHighScore
                  ? 'NEW #1 LOCAL HIGH SCORE!'
                  : result.leaderboardRank
                    ? `RANKED #${result.leaderboardRank} ON LOCAL LEADERBOARD`
                    : 'NEW RECORD SET'}
              </span>
            </span>
            {result.isNewBestTime && (
              <span className="font-mono-num font-bold text-emerald-300">NEW FASTEST TIME</span>
            )}
          </div>
        )}

        {!result.success && result.failReason && (
          <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/25 rounded-lg px-4 py-2.5">
            {result.failReason}
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white/4 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">
              {isObstacle ? 'Final Time' : 'Flight Time'}
            </div>
            <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
              {result.elapsedSec.toFixed(1)}s
            </div>
          </div>
          <div className="bg-white/4 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">
              {isObstacle ? 'Run Score' : 'Mission Score'}
            </div>
            <div
              className={`font-mono-num text-lg font-semibold mt-0.5 ${
                isObstacle ? 'text-amber-300' : 'text-white'
              }`}
            >
              {result.score.toLocaleString()}
            </div>
          </div>
          <div className="bg-white/4 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">Credits Earned</div>
            <div className="font-mono-num text-lg font-semibold text-sky-400 mt-0.5">
              +{result.creditsEarned.toLocaleString()}
            </div>
          </div>
          <div className="bg-white/4 rounded-lg p-3">
            <div className="text-[11px] text-slate-400">Pilot XP</div>
            <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
              +{result.xpEarned} XP
            </div>
          </div>
        </div>

        {/* Obstacle Challenge Run Breakdown */}
        {isObstacle && (
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-slate-400">Best Streak</span>
              <span className="font-mono-num font-bold text-sky-300">
                {result.maxStreak ?? 0} gates
              </span>
            </div>
            <div className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-slate-400">Collisions</span>
              <span
                className={`font-mono-num font-bold ${
                  (result.collisionsCount ?? 0) === 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {(result.collisionsCount ?? 0) === 0 ? 'CLEAN' : result.collisionsCount}
              </span>
            </div>
            <div className="bg-white/3 border border-white/8 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-slate-400">Penalty</span>
              <span className="font-mono-num font-bold text-slate-200">
                +{(result.penaltySec ?? 0).toFixed(1)}s
              </span>
            </div>
          </div>
        )}

        {/* Top-5 Local High Scores Table for Obstacle Challenges */}
        {isObstacle && highScores.length > 0 && (
          <div className="rounded-lg bg-[#070C14] border border-white/10 p-3">
            <div className="text-[11px] font-display font-bold text-amber-300 tracking-wider mb-1.5 flex items-center justify-between">
              <span>LOCAL TOP 5 RECORDS</span>
              <span className="font-mono-num text-[10px] text-slate-500">SAVED ON DEVICE</span>
            </div>
            <div className="divide-y divide-white/8">
              {highScores.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`py-1.5 flex items-center justify-between gap-2 text-xs ${
                    result.leaderboardRank === idx + 1 ? 'text-amber-200 font-semibold' : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num w-5 text-amber-400 font-bold">#{idx + 1}</span>
                    <span className="truncate">{entry.callsign}</span>
                    <span className="text-[10px] text-slate-500 truncate hidden sm:inline">
                      {entry.aircraftName}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono-num shrink-0">
                    <span>{entry.timeSec.toFixed(1)}s</span>
                    <span className="text-amber-300 font-bold">
                      {entry.score.toLocaleString()}
                    </span>
                    <span className="text-sky-300 font-bold w-4 text-right">{entry.grade}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(result.firstClearBonus > 0 || result.leveledUp) && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-sky-500/10 border border-sky-400/30 rounded-lg px-4 py-2.5 text-xs text-sky-200">
            {result.firstClearBonus > 0 && (
              <span>
                First-Clear Bonus included: +{result.firstClearBonus.toLocaleString()} CR
              </span>
            )}
            {result.leveledUp && (
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-sky-400" />
                Promoted to Level {result.newLevel} ({getPilotRankTitle(result.newLevel)})
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onReturnHangar}
            className="min-h-[46px] px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
          >
            Hangar Menu
          </button>
          <button
            type="button"
            onClick={onMissionSelect}
            className="min-h-[46px] px-4 py-2.5 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-medium text-white cursor-pointer"
          >
            {isObstacle ? 'All Challenges' : 'All Missions'}
          </button>
          <button
            type="button"
            onClick={onRetry}
            className={`min-h-[46px] px-6 py-2.5 rounded-lg font-display font-bold text-xs tracking-wider cursor-pointer ${
              isObstacle
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {isObstacle ? 'Run Again' : 'Retry Mission'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 10: PLAYER PROGRESSION & PILOT PROFILE
 * ============================================================================ */
interface ProgressionProps {
  save: PlayerSaveData;
  onBack: () => void;
  onRenameCallsign: (callsign: string) => void;
  onResetProgress: () => void;
}

export const ProgressionScreen: React.FC<ProgressionProps> = ({
  save,
  onBack,
  onRenameCallsign,
  onResetProgress,
}) => {
  const [callsignInput, setCallsignInput] = useState(save.callsign);
  const [confirmReset, setConfirmReset] = useState(false);

  const xpNeeded = getXpForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / Math.max(1, xpNeeded)) * 100));
  const rankTitle = getPilotRankTitle(save.level);
  const flightMins = Math.floor(save.stats.totalFlightSec / 60);

  return (
    <div className="fixed inset-0 z-30 bg-[#070A0F]/94 flex flex-col p-4 sm:p-6 overflow-hidden">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              Pilot Profile & Progression
            </h1>
            <p className="text-xs text-slate-400">
              Local Offline Save · Level {save.level} · {rankTitle}
            </p>
          </div>
        </div>
        <div className="font-mono-num text-base font-bold text-sky-400">
          {save.credits.toLocaleString()} CR
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto skyline-scroll pt-4 grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Left: Callsign, Level & Career Metrics */}
        <div className="md:col-span-6 flex flex-col gap-4">
          <div className="bg-[#0B1019] border border-white/10 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-sky-400">{rankTitle}</div>
                <div className="font-display text-2xl font-bold text-white mt-0.5">
                  Level {save.level}
                </div>
              </div>
              <div className="text-right font-mono-num text-xs text-slate-400">
                {save.xp} / {xpNeeded} XP
              </div>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-sky-400" style={{width: `${xpPct}%`}} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (callsignInput.trim()) onRenameCallsign(callsignInput.trim());
              }}
              className="mt-5 flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={18}
                value={callsignInput}
                onChange={(e) => setCallsignInput(e.target.value)}
                aria-label="Pilot Callsign"
                className="flex-1 min-h-[42px] px-3 rounded-lg bg-[#070A0F] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-medium text-white cursor-pointer"
              >
                Update Callsign
              </button>
            </form>
          </div>

          <div className="bg-[#0B1019] border border-white/10 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-400">Flight Time</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {flightMins}m {Math.floor(save.stats.totalFlightSec % 60)}s
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Distance Flown</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {save.stats.totalDistanceKm.toFixed(1)} km
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Missions Cleared</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {save.stats.missionsCompleted}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Rings Cleared</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {save.stats.ringsCleared}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Precision Landings</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {save.stats.perfectLandings}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Fleet Owned</div>
              <div className="font-mono-num text-lg font-semibold text-white mt-0.5">
                {save.ownedAircraftIds.length} / {AIRCRAFT_CATALOG.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Passport Logged</div>
              <div className="font-mono-num text-lg font-semibold text-emerald-300 mt-0.5">
                {(save.discoveredIds ?? []).length} / {DISCOVERY_CATALOG.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Dispatches Done</div>
              <div className="font-mono-num text-lg font-semibold text-sky-300 mt-0.5">
                {save.stats.dispatchesCompleted ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Best Stunt Chain</div>
              <div className="font-mono-num text-lg font-semibold text-amber-300 mt-0.5">
                ×{Math.max(1, save.stats.bestStuntCombo ?? 1)}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Mission Records & Rank Ladder */}
        <div className="md:col-span-6 flex flex-col gap-4">
          <div className="bg-[#0B1019] border border-amber-400/20 rounded-xl p-5">
            <h2 className="font-display text-sm font-semibold text-amber-300 mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>Obstacle Challenge Local Records</span>
            </h2>
            <div className="divide-y divide-white/8">
              {MISSIONS.filter((m) => m.type === 'obstacle_challenge').map((m) => {
                const top = save.challengeHighScores?.[m.id]?.[0];
                return (
                  <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-100 font-medium">{m.title}</div>
                      <div className="text-slate-500">
                        {top ? `${top.callsign} · ${top.aircraftName}` : m.district}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-amber-300 font-bold">
                        {top ? `${top.score.toLocaleString()} PTS` : 'No Record'}
                      </div>
                      <div className="text-slate-400">
                        {top ? `${top.timeSec.toFixed(1)}s · Grade ${top.grade}` : '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0B1019] border border-white/10 rounded-xl p-5">
            <h2 className="font-display text-sm font-semibold text-white mb-3">
              Contract Mission Records
            </h2>
            <div className="divide-y divide-white/8">
              {MISSIONS.filter(
                (m) => m.type !== 'free_flight' && m.type !== 'obstacle_challenge',
              ).map((m) => {
                const rec = save.missionRecords[m.id];
                return (
                  <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-100 font-medium">{m.title}</div>
                      <div className="text-slate-500">{m.subtitle}</div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-sky-400 font-semibold">
                        {rec?.bestGrade ? `Grade ${rec.bestGrade}` : 'Unplayed'}
                      </div>
                      <div className="text-slate-400">
                        {rec?.bestTimeSec ? `${rec.bestTimeSec.toFixed(1)}s` : '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0B1019] border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-200">
                Rank Progression ({PILOT_RANKS.map((r) => r.title).slice(0, 3).join(' → ')} …)
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Progress auto-saves locally on device and syncs to Android storage.
              </div>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 text-xs text-slate-300 whitespace-nowrap cursor-pointer"
              >
                Reset Save
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-white/8 text-xs text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
