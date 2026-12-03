import React from 'react';
import {
  CloudRain,
  Compass,
  Flag,
  Gauge,
  Gift,
  Navigation,
  Plane,
  Settings,
  Sun,
  Trophy,
  Wrench,
} from 'lucide-react';
import {SaveManager} from '../core/SaveManager';
import {
  AIRCRAFT_CATALOG,
  DISCOVERY_CATALOG,
  getPilotRankTitle,
  getXpForLevel,
} from '../data/catalog';
import type {PlayerSaveData, ScreenId, TimeOfDay, WeatherMode} from '../types';
import {UI_ASSETS} from './assets';

interface MainMenuProps {
  save: PlayerSaveData;
  onNavigate: (screen: ScreenId) => void;
  onOpenObstacleChallenges: () => void;
  onOpenDailyRewards: () => void;
  onOpenPassport: () => void;
  onQuickFreeFlight: () => void;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onToggleDynamicCycle: () => void;
  onChangeWeatherMode: (mode: WeatherMode) => void;
  onOpenSettings: () => void;
}

const TOD_OPTIONS: {id: TimeOfDay; label: string}[] = [
  {id: 'dawn', label: 'Dawn'},
  {id: 'day', label: 'Day'},
  {id: 'sunset', label: 'Sunset'},
  {id: 'night', label: 'Night'},
];

const WEATHER_OPTIONS: {id: WeatherMode; label: string}[] = [
  {id: 'auto', label: 'Dynamic'},
  {id: 'clear', label: 'Clear'},
  {id: 'light_rain', label: 'Rain'},
  {id: 'overcast_fog', label: 'Fog'},
];

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onNavigate,
  onOpenObstacleChallenges,
  onOpenDailyRewards,
  onOpenPassport,
  onQuickFreeFlight,
  onChangeTimeOfDay,
  onToggleDynamicCycle,
  onChangeWeatherMode,
  onOpenSettings,
}) => {
  const activeCraft =
    AIRCRAFT_CATALOG.find((a) => a.id === save.selectedAircraftId) ?? AIRCRAFT_CATALOG[0];
  const xpNeeded = getXpForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / Math.max(1, xpNeeded)) * 100));
  const rankTitle = getPilotRankTitle(save.level);
  const topObstacleScore = Object.values(save.challengeHighScores ?? {}).reduce(
    (max, list) => Math.max(max, list[0]?.score ?? 0),
    0,
  );
  const canClaimDaily = SaveManager.canClaimDailyReward(save);
  const dailyCount = save.dailyLogin.claimedDays;
  const secretUnlocked = save.dailyLogin.secretCraftUnlocked || dailyCount >= 7;

  return (
    <div
      className="fixed inset-0 z-20 h-[100dvh] pointer-events-none flex flex-col justify-between gap-2 overflow-hidden"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
      }}
    >
      {/* Top 3-Zone Navigation Contract */}
      <header className="pointer-events-auto shrink-0 flex items-center justify-between gap-3 bg-[#080C14]/88 border border-white/10 rounded-xl px-3.5 sm:px-5 py-2 sm:py-2.5">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src={UI_ASSETS.appEmblem}
            alt="Skyline Zero"
            referrerPolicy="no-referrer"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-md object-cover border border-white/15"
          />
          <span className="font-display text-sm sm:text-lg font-bold tracking-[0.16em] text-white whitespace-nowrap">
            SKYLINE ZERO
          </span>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => onNavigate('mission_select')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Missions
          </button>
          <button
            type="button"
            onClick={onOpenObstacleChallenges}
            className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Obstacles
          </button>
          <button
            type="button"
            onClick={() => onNavigate('aircraft_select')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fleet
          </button>
          <button
            type="button"
            onClick={() => onNavigate('garage')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Garage
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upgrades')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upgrades
          </button>
          <button
            type="button"
            onClick={() => onNavigate('progression')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Profile
          </button>
        </nav>

        {/* Zone 3: Passport, Daily Drops, Pilot credits, Profile (mobile/landscape) & Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPassport}
            aria-label="Pilot's Passport Discoveries"
            className="min-h-[38px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-lg border border-sky-400/35 bg-sky-500/12 hover:bg-sky-500/22 text-sky-200 text-[11px] sm:text-xs font-display font-bold tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300 shrink-0" />
            <span className="font-mono-num">
              {(save.discoveredIds ?? []).length}/{DISCOVERY_CATALOG.length}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenDailyRewards}
            aria-label="Daily Supply Drops"
            className={`min-h-[38px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-lg border text-[11px] sm:text-xs font-display font-bold tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              canClaimDaily
                ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/70 text-emerald-200'
                : 'bg-white/6 hover:bg-white/12 border-white/12 text-slate-200'
            }`}
          >
            <Gift
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                canClaimDaily || secretUnlocked ? 'text-emerald-300' : 'text-amber-300'
              }`}
            />
            <span>
              {canClaimDaily ? `Drop ${dailyCount + 1}/7` : secretUnlocked ? 'X9 Drop' : `Day ${dailyCount}/7`}
            </span>
          </button>
          <div className="text-right hidden sm:block">
            <div className="font-mono-num text-sm font-semibold text-white">
              {save.credits.toLocaleString()} CR
            </div>
            <div className="text-xs text-slate-400">
              Lv.{save.level} · {rankTitle}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progression')}
            aria-label="Pilot Profile"
            className="md:hidden min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-sky-400 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center stays 100% open to admire the live 3D VTOL hovering above the coastal skyline */}

      {/* Bottom unified command deck */}
      <div className="pointer-events-auto shrink-0 flex flex-col gap-2">
        {/* Compact active craft & atmosphere bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="bg-[#080C14]/88 border border-white/10 rounded-lg px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-3">
            <div>
              <div className="text-[10px] sm:text-xs text-slate-400 leading-tight">
                Active · {activeCraft.designation}
              </div>
              <div className="font-display text-xs sm:text-base font-semibold text-white leading-tight">
                {activeCraft.name}
              </div>
            </div>
            <div className="h-6 w-px bg-white/10 hidden sm:block" />
            <div className="hidden sm:block min-w-[104px]">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>{save.callsign}</span>
                <span className="font-mono-num text-slate-200">{xpPct}% XP</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400" style={{width: `${xpPct}%`}} />
              </div>
            </div>
          </div>

          {/* Live Atmosphere & Dynamic Weather Switchers */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
            <div className="bg-[#080C14]/88 border border-white/10 rounded-lg p-0.5 sm:p-1 flex items-center gap-0.5 sm:gap-1 shrink-0">
              <CloudRain className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5 hidden md:block" />
              {WEATHER_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onChangeWeatherMode(w.id)}
                  className={`min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    save.settings.weatherMode === w.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div className="bg-[#080C14]/88 border border-white/10 rounded-lg p-0.5 sm:p-1 flex items-center gap-0.5 sm:gap-1 shrink-0">
              <Sun className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5 hidden md:block" />
              {TOD_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTimeOfDay(t.id)}
                  className={`min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !save.settings.dynamicTimeCycle && save.settings.timeOfDay === t.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onToggleDynamicCycle}
                title="Smoothly transition continuously from Dawn through Day, Sunset, and Night"
                className={`min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  save.settings.dynamicTimeCycle
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-amber-200/80 hover:text-white hover:bg-white/5'
                }`}
              >
                Live
              </button>
            </div>
          </div>
        </div>

        {/* Main Action Row (Always 6 columns in landscape so it never stacks off-screen on high Screen Zoom!) */}
        <div className="bg-[#080C14]/92 border border-white/10 rounded-xl p-1.5 sm:p-2 grid grid-cols-3 landscape:grid-cols-6 sm:grid-cols-6 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onNavigate('mission_select')}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display font-bold text-xs sm:text-sm tracking-wider flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Missions</span>
          </button>

          <button
            type="button"
            onClick={onOpenObstacleChallenges}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-display font-bold text-xs sm:text-sm tracking-wider flex flex-col items-center justify-center leading-tight transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="flex items-center gap-1">
              <Flag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Obstacles</span>
            </span>
            {topObstacleScore > 0 && (
              <span className="font-mono-num text-[9px] font-bold text-slate-900/85">
                TOP {topObstacleScore.toLocaleString()}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onQuickFreeFlight}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-lg bg-white/8 hover:bg-white/14 border border-white/10 text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400 shrink-0" />
            <span>Free Flight</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('garage')}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-100 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plane className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
            <span>Garage</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('upgrades')}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-100 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
            <span>Upgrades</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('aircraft_select')}
            className="min-h-[42px] sm:min-h-[48px] px-2.5 sm:px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-100 font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
            <span>Fleet</span>
          </button>

          {/* Compact portrait-only Profile trigger */}
          <button
            type="button"
            onClick={() => onNavigate('progression')}
            className="col-span-3 landscape:hidden sm:hidden min-h-[38px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
          >
            <Trophy className="w-3.5 h-3.5 text-sky-400" />
            <span>
              Pilot Profile · {save.credits.toLocaleString()} CR · Lv.{save.level}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
