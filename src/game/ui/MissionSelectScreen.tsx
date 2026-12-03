import React, {useMemo, useState} from 'react';
import {ArrowLeft, Clock, Compass, Flag, Navigation, Play, Trophy} from 'lucide-react';
import {MISSIONS} from '../data/catalog';
import type {MissionDefinition, PlayerSaveData} from '../types';

type MissionFilterTab = 'all' | 'obstacle' | 'contracts';

interface MissionSelectScreenProps {
  save: PlayerSaveData;
  initialTab?: MissionFilterTab;
  onBack: () => void;
  onLaunchMission: (mission: MissionDefinition) => void;
}

export const MissionSelectScreen: React.FC<MissionSelectScreenProps> = ({
  save,
  initialTab = 'all',
  onBack,
  onLaunchMission,
}) => {
  const [tab, setTab] = useState<MissionFilterTab>(initialTab);

  const filteredMissions = useMemo(() => {
    if (tab === 'obstacle') {
      return MISSIONS.filter((m) => m.type === 'obstacle_challenge');
    }
    if (tab === 'contracts') {
      return MISSIONS.filter((m) => m.type !== 'obstacle_challenge');
    }
    return MISSIONS;
  }, [tab]);

  const [selectedId, setSelectedId] = useState(() => {
    if (initialTab === 'obstacle') {
      return MISSIONS.find((m) => m.type === 'obstacle_challenge')?.id ?? MISSIONS[0].id;
    }
    return MISSIONS[0].id;
  });

  const selected =
    filteredMissions.find((m) => m.id === selectedId) ?? filteredMissions[0] ?? MISSIONS[0];
  const record = save.missionRecords[selected.id];
  const isObstacle = selected.type === 'obstacle_challenge';
  const highScores = save.challengeHighScores?.[selected.id] ?? [];

  const handleTabChange = (next: MissionFilterTab) => {
    setTab(next);
    const list =
      next === 'obstacle'
        ? MISSIONS.filter((m) => m.type === 'obstacle_challenge')
        : next === 'contracts'
          ? MISSIONS.filter((m) => m.type !== 'obstacle_challenge')
          : MISSIONS;
    if (list.length > 0 && !list.some((m) => m.id === selectedId)) {
      setSelectedId(list[0].id);
    }
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#070A0F]/92 flex flex-col p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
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
              {tab === 'obstacle' ? 'Timed Obstacle Challenges' : 'Mission Operations'}
            </h1>
            <p className="text-xs text-slate-400">
              Expanded 4.8km × 4.8km Frontier · 15 VTOL Pads &amp; 15 Operations
            </p>
          </div>
        </div>

        {/* Filter Tabs + Credits */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg p-1">
            {(
              [
                ['all', 'All'],
                ['obstacle', 'Obstacles'],
                ['contracts', 'Contracts'],
              ] as [MissionFilterTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleTabChange(id)}
                className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? id === 'obstacle'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="text-right hidden sm:block">
            <div className="font-mono-num text-sm font-semibold text-white">
              {save.credits.toLocaleString()} CR
            </div>
            <div className="text-xs text-slate-400">
              {save.stats.missionsCompleted} Completed
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Landscape Layout */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-5 pt-4">
        {/* Left Mission List */}
        <div className="md:col-span-5 overflow-y-auto skyline-scroll pr-1 flex flex-col gap-2">
          {filteredMissions.map((m) => {
            const rec = save.missionRecords[m.id];
            const topBoard = save.challengeHighScores?.[m.id]?.[0];
            const isActive = m.id === selected.id;
            const mObstacle = m.type === 'obstacle_challenge';
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  isActive
                    ? mObstacle
                      ? 'bg-[#1D160B] border-amber-400/75'
                      : 'bg-[#101A2B] border-sky-400/70'
                    : 'bg-[#0B1019] border-white/8 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold flex items-center gap-1.5 ${
                      mObstacle ? 'text-amber-400' : 'text-sky-400'
                    }`}
                  >
                    {mObstacle && <Flag className="w-3 h-3" />}
                    <span>
                      {m.index > 0
                        ? `${String(m.index).padStart(2, '0')}. ${m.subtitle}`
                        : 'Open Exploration'}
                    </span>
                    {m.weather === 'light_rain' && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                        · Storm
                      </span>
                    )}
                  </span>
                  <span className="font-mono-num text-xs text-slate-400">
                    {topBoard
                      ? `Top ${topBoard.score.toLocaleString()}`
                      : rec?.bestGrade
                        ? `Best ${rec.bestGrade}`
                        : m.difficulty}
                  </span>
                </div>
                <div className="font-display text-base font-semibold text-white mt-0.5">
                  {m.title}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 mt-1.5">
                  <span className="truncate pr-2">{m.district}</span>
                  <span className="font-mono-num text-slate-200 shrink-0">
                    {m.creditReward > 0 ? `${m.creditReward.toLocaleString()} CR` : 'Practice'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Mission Briefing, Local High Scores & Launch Panel */}
        <div className="md:col-span-7 bg-[#0B1019] border border-white/10 rounded-xl p-5 flex flex-col justify-between overflow-y-auto skyline-scroll">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
              <div>
                <div
                  className={`text-xs font-semibold ${
                    isObstacle ? 'text-amber-400' : 'text-sky-400'
                  }`}
                >
                  {selected.subtitle} · {selected.difficulty}
                </div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {selected.title}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Destination</div>
                <div className="text-sm font-medium text-white">{selected.destinationLabel}</div>
              </div>
            </div>

            <p className="mt-3.5 text-sm text-slate-300 leading-relaxed">{selected.briefing}</p>

            {/* Objectives */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-400 tracking-wider mb-2">
                {isObstacle ? 'OBSTACLE COURSE RULES' : 'FLIGHT OBJECTIVES'}
              </div>
              <ul className="space-y-1.5">
                {selected.objectives.map((obj, idx) => (
                  <li key={idx} className="text-sm text-slate-200 flex items-start gap-2.5">
                    <span
                      className={`font-mono-num text-xs mt-0.5 ${
                        isObstacle ? 'text-amber-400' : 'text-sky-400'
                      }`}
                    >
                      0{idx + 1}.
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Local High Scores Leaderboard (Obstacle Challenges) */}
            {isObstacle && (
              <div className="mt-5 rounded-xl bg-[#070C14] border border-amber-400/25 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300 tracking-wider">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>LOCAL HIGH SCORES (TOP 5)</span>
                  </div>
                  <span className="text-[10px] font-mono-num text-slate-400">
                    PAR {selected.parTimeSec}s · {selected.waypoints.length} GATES
                  </span>
                </div>

                {highScores.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">
                    No local records posted yet. Complete this obstacle run to claim #1 on your
                    device!
                  </div>
                ) : (
                  <div className="divide-y divide-white/8">
                    {highScores.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`font-mono-num font-bold w-5 ${
                              idx === 0 ? 'text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="text-white font-semibold truncate">
                            {entry.callsign}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                            {entry.aircraftName}
                          </span>
                          {entry.cleanRun && (
                            <span className="text-[9px] font-mono-num font-bold text-emerald-300">
                              CLEAN
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono-num">
                          <span className="text-slate-300">{entry.timeSec.toFixed(1)}s</span>
                          <span className="text-amber-300 font-bold">
                            {entry.score.toLocaleString()}
                          </span>
                          <span className="text-sky-300 font-bold w-4 text-right">
                            {entry.grade}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Mission Metrics Strip */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/8">
              <div>
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Time Limit</span>
                </div>
                <div className="font-mono-num text-base font-semibold text-white mt-0.5">
                  {selected.timeLimitSec > 0 ? `${selected.timeLimitSec}s` : 'Unlimited'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Credit Payout</div>
                <div className="font-mono-num text-base font-semibold text-sky-400 mt-0.5">
                  {selected.creditReward > 0
                    ? `${selected.creditReward.toLocaleString()} CR`
                    : 'Free Roam'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Pilot XP</div>
                <div className="font-mono-num text-base font-semibold text-white mt-0.5">
                  {selected.xpReward > 0 ? `+${selected.xpReward} XP` : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">
                  {isObstacle ? 'High Score' : 'Personal Best'}
                </div>
                <div className="font-mono-num text-base font-semibold text-white mt-0.5">
                  {isObstacle
                    ? highScores[0]
                      ? highScores[0].score.toLocaleString()
                      : 'Not Set'
                    : record?.bestTimeSec
                      ? `${record.bestTimeSec.toFixed(1)}s (${record.bestGrade})`
                      : 'Not Set'}
                </div>
              </div>
            </div>
          </div>

          {/* Launch Action */}
          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              {selected.type === 'free_flight' ? (
                <Compass className="w-4 h-4 text-sky-400" />
              ) : isObstacle ? (
                <Flag className="w-4 h-4 text-amber-400" />
              ) : (
                <Navigation className="w-4 h-4 text-sky-400" />
              )}
              <span>
                Atmosphere: <span className="text-slate-200 capitalize">{selected.timeOfDay}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onLaunchMission(selected)}
              className={`min-h-[48px] px-7 py-3 rounded-lg font-display font-bold text-sm tracking-wider flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isObstacle
                  ? 'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950'
                  : 'bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {selected.type === 'free_flight'
                  ? 'Launch Free Flight'
                  : isObstacle
                    ? 'Start Obstacle Run'
                    : 'Launch Mission'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

