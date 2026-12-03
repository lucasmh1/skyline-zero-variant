import React from 'react';
import {
  CheckCircle2,
  Coins,
  Cpu,
  Gift,
  Lock,
  Play,
  Radio,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import {DAILY_REWARD_SCHEDULE} from '../data/catalog';
import {SaveManager} from '../core/SaveManager';
import type {DailyRewardDay, PlayerSaveData} from '../types';

interface DailyRewardsModalProps {
  save: PlayerSaveData;
  justClaimed: DailyRewardDay | null;
  justUnlockedSecret: boolean;
  onClaimToday: () => void;
  onInspectSecretCraft: () => void;
  onReplayUnlockSplash: () => void;
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({
  save,
  justClaimed,
  justUnlockedSecret,
  onClaimToday,
  onInspectSecretCraft,
  onReplayUnlockSplash,
  onClose,
}) => {
  const {dailyLogin} = save;
  const claimedCount = dailyLogin.claimedDays;
  const canClaimNow = SaveManager.canClaimDailyReward(save);
  const nextDayIndex = Math.min(6, claimedCount);
  const nextReward = DAILY_REWARD_SCHEDULE[nextDayIndex];
  const unlocked = dailyLogin.secretCraftUnlocked || claimedCount >= 7;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto bg-[#040811]/88 flex items-center justify-center"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[calc(100dvh-20px)] bg-[#0A1322] border border-emerald-400/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10 bg-[#070E1A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                7-Day Classified Supply Drops
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Claim daily credits &amp; 7 military collector components to assemble SPECTRE-X9 Phantom
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Rewards"
            className="w-9 h-9 rounded-lg bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto skyline-scroll p-3 sm:p-4 space-y-3">
          {/* Assembly Progress / Secret Military VTOL Banner */}
          <div
            className={`rounded-xl border p-3 sm:p-3.5 ${
              unlocked
                ? 'bg-emerald-950/55 border-emerald-400/50'
                : 'bg-[#0F1B2E] border-white/12'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Shield className={`w-4 h-4 shrink-0 ${unlocked ? 'text-emerald-300' : 'text-amber-300'}`} />
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold text-white">
                    {unlocked
                      ? 'SPECTRE-X9 PHANTOM — ASSEMBLED & UNLOCKED'
                      : 'CLASSIFIED PROJECT: SPECTRE-X9 PHANTOM'}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Military Stealth VTOL · Tactical Dark Green or Stealth Matte Black · VHF TAC-SCANNER Only (No FM Radio)
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-xs font-bold text-emerald-300">
                  {claimedCount}/7 PARTS
                </span>
                {unlocked && (
                  <>
                    <button
                      type="button"
                      onClick={onReplayUnlockSplash}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 font-display font-semibold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Replay Reveal</span>
                    </button>
                    <button
                      type="button"
                      onClick={onInspectSecretCraft}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Equip &amp; Inspect</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 7-Segment Assembly Bar */}
            <div className="grid grid-cols-7 gap-1.5">
              {DAILY_REWARD_SCHEDULE.map((item) => {
                const ownedPart = dailyLogin.collectedPartIds.includes(item.partId);
                return (
                  <div
                    key={item.partId}
                    className={`h-2 rounded-full transition-colors ${
                      ownedPart ? 'bg-emerald-400' : 'bg-white/10'
                    }`}
                  />
                );
              })}
            </div>

            {justClaimed && (
              <div className="mt-2.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-emerald-300">Day {justClaimed.day} Collected:</strong> +
                  {justClaimed.credits.toLocaleString()} CR &amp;{' '}
                  <strong className="text-white">{justClaimed.partName}</strong> ({justClaimed.partCode})
                </span>
                {justUnlockedSecret && (
                  <span className="font-display font-bold text-amber-300">
                    ALL 7 PARTS COMBINED!
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 7-Day Collector Calendar Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {DAILY_REWARD_SCHEDULE.map((item, idx) => {
              const isClaimed = idx < claimedCount;
              const isNext = idx === claimedCount && !unlocked;
              const isFinal = item.day === 7;

              return (
                <div
                  key={item.day}
                  className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                    isClaimed
                      ? 'bg-emerald-950/35 border-emerald-400/40'
                      : isNext
                        ? 'bg-sky-950/45 border-sky-400/65'
                        : isFinal
                          ? 'bg-[#131A28] border-amber-400/35'
                          : 'bg-[#0D1626] border-white/10 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-display text-[11px] font-bold ${
                        isClaimed
                          ? 'text-emerald-300'
                          : isNext
                            ? 'text-sky-300'
                            : isFinal
                              ? 'text-amber-300'
                              : 'text-slate-400'
                      }`}
                    >
                      DAY {item.day}
                    </span>
                    {isClaimed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : isNext ? (
                      <Cpu className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1 font-mono-num text-xs font-bold text-amber-300">
                      <Coins className="w-3 h-3 shrink-0" />
                      <span>+{item.credits.toLocaleString()}</span>
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-white leading-tight">
                      {item.partName}
                    </div>
                    <div className="mt-0.5 text-[10px] font-mono-num text-slate-400">
                      {item.partCode}
                    </div>
                  </div>

                  <div className="text-[10px] font-semibold pt-1 border-t border-white/8">
                    {isClaimed ? (
                      <span className="text-emerald-300">Collected</span>
                    ) : isNext ? (
                      <span className="text-sky-300">
                        {canClaimNow ? 'Ready Today' : 'Next Login'}
                      </span>
                    ) : isFinal ? (
                      <span className="text-amber-300">Unlocks VTOL</span>
                    ) : (
                      <span className="text-slate-500">Locked</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Secret Military Spec Footer Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#08101E] border border-white/10 text-[11px] text-slate-300">
            <div className="flex items-center gap-2">
              <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                <strong>SPECTRE-X9 Comms:</strong> Encrypted Police &amp; Air-Patrol TAC-SCANNER only — commercial FM radio disabled.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rounded-sm bg-[#283626] border border-white/30" />
              <span className="inline-block w-3 h-3 rounded-sm bg-[#14171C] border border-white/30" />
              <span className="text-slate-400">Dark Green &amp; Matte Black Only</span>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-white/10 bg-[#070E1A]">
          <div className="text-[11px] text-slate-400">
            {unlocked
              ? 'All 7 classified supply drops assembled'
              : `Supply Drop Progress: ${claimedCount}/7 Days`}
          </div>

          <div className="flex items-center gap-2">
            {!unlocked && canClaimNow && nextReward ? (
              <button
                type="button"
                onClick={onClaimToday}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <Gift className="w-4 h-4" />
                <span>
                  Claim Day {nextReward.day} (+{nextReward.credits.toLocaleString()} CR)
                </span>
              </button>
            ) : !unlocked ? (
              <div className="text-xs text-slate-400 px-2">
                Today&apos;s drop claimed — return tomorrow for Day {claimedCount + 1}/7
              </div>
            ) : (
              <button
                type="button"
                onClick={onInspectSecretCraft}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Open SPECTRE-X9 in Garage</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
