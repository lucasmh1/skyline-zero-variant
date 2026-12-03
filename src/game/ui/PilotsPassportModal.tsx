import React, {useState} from 'react';
import {CheckCircle2, Compass, Lock, MapPin, Sparkles, X} from 'lucide-react';
import {DISCOVERY_CATALOG} from '../data/catalog';
import type {DiscoveryCategory} from '../types';

interface PilotsPassportModalProps {
  discoveredIds: string[];
  onClose: () => void;
}

const CATEGORY_LABELS: Record<DiscoveryCategory | 'all', string> = {
  all: 'All',
  easter_egg: 'Easter Eggs',
  landmark: 'Landmarks',
  stunt_spot: 'Stunt Spots',
};

export const PilotsPassportModal: React.FC<PilotsPassportModalProps> = ({
  discoveredIds,
  onClose,
}) => {
  const [filter, setFilter] = useState<DiscoveryCategory | 'all'>('all');
  const discoveredSet = new Set(discoveredIds);
  const total = DISCOVERY_CATALOG.length;
  const count = DISCOVERY_CATALOG.filter((d) => discoveredSet.has(d.id)).length;
  const pct = Math.round((count / Math.max(1, total)) * 100);

  const items =
    filter === 'all'
      ? DISCOVERY_CATALOG
      : DISCOVERY_CATALOG.filter((d) => d.category === filter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-sky-400/25 bg-[#070E1B]/95 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wider text-white uppercase">
                Pilot&apos;s Passport
              </h2>
              <p className="text-xs text-slate-400">
                Fly close to hidden Easter eggs &amp; landmarks across Aurelia Bay to earn bonus credits
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Close Pilot's Passport"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar & Category Filters */}
        <div className="border-b border-white/10 bg-[#0A1426] px-5 py-3">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="text-sky-300">
              {count} / {total} Discovered
            </span>
            <span className="tabular-nums text-slate-300">{pct}% Complete</span>
          </div>
          <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
              style={{width: `${pct}%`}}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'easter_egg', 'landmark', 'stunt_spot'] as const).map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Discovery Grid */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {items.map((item) => {
            const found = discoveredSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 transition ${
                  found
                    ? 'border-emerald-400/35 bg-emerald-950/25'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {found ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <span
                      className={`text-sm font-bold ${
                        found ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      found
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {found ? 'LOGGED' : `+${item.creditReward} CR`}
                  </span>
                </div>

                <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-400">
                  <MapPin className="h-3 w-3 text-sky-400" />
                  <span>{item.district}</span>
                  <span>•</span>
                  <span className="capitalize">{CATEGORY_LABELS[item.category]}</span>
                </div>

                {found ? (
                  <p className="text-xs leading-relaxed text-emerald-100/90">
                    {item.description}
                  </p>
                ) : (
                  <p className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-400 italic">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400/80" />
                    <span>Hint: {item.hint}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
