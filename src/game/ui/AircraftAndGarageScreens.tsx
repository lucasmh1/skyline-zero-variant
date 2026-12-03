import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Lock,
  Palette,
  RotateCcw,
  Shield,
  Wrench,
} from 'lucide-react';
import {computeEffectiveStats} from '../core/SaveManager';
import {
  AIRCRAFT_CATALOG,
  FINISH_OPTIONS,
  getDefaultCustomization,
  getUpgradeCost,
  INTERIOR_OPTIONS,
  PAINT_OPTIONS,
  SKIN_OPTIONS,
  THRUSTER_FX_OPTIONS,
  UPGRADE_CATALOG,
} from '../data/catalog';
import type {
  AircraftCustomization,
  PlayerSaveData,
  UpgradeKey,
} from '../types';

/* ============================================================================
 * SCREEN 3: AIRCRAFT FLEET SELECTION — Futuristic Right Slide-Out Showroom Drawer
 * ============================================================================ */
interface AircraftSelectProps {
  save: PlayerSaveData;
  onBack: () => void;
  onPreviewCraft: (aircraftId: string) => void;
  onSelectOrBuy: (aircraftId: string) => void;
  onOpenDailyRewards: () => void;
  onOpenGarage: () => void;
  onOpenUpgrades: () => void;
  onDragOrbit: (dx: number, dy: number) => void;
  onDragState: (active: boolean) => void;
  onPanelOpenChange: (open: boolean) => void;
}

export const AircraftSelectScreen: React.FC<AircraftSelectProps> = ({
  save,
  onBack,
  onPreviewCraft,
  onSelectOrBuy,
  onOpenDailyRewards,
  onOpenGarage,
  onOpenUpgrades,
  onDragOrbit,
  onDragState,
  onPanelOpenChange,
}) => {
  const [viewedId, setViewedId] = useState(save.selectedAircraftId);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const dragRef = useRef<{active: boolean; x: number; y: number}>({active: false, x: 0, y: 0});

  useEffect(() => {
    onPanelOpenChange(drawerOpen);
  }, [drawerOpen, onPanelOpenChange]);

  const craft = AIRCRAFT_CATALOG.find((a) => a.id === viewedId) ?? AIRCRAFT_CATALOG[0];
  const owned = save.ownedAircraftIds.includes(craft.id);
  const equipped = save.selectedAircraftId === craft.id;
  const levelMet = save.level >= craft.unlockLevel;
  const canAfford = save.credits >= craft.price;
  const stats = computeEffectiveStats(craft.id, save.upgrades[craft.id]);

  const handleChoose = (id: string) => {
    setViewedId(id);
    onPreviewCraft(id);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
      {/* Unobstructed Fullscreen 3D Orbit Inspector */}
      <div
        className="fixed inset-0 pointer-events-auto cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = {active: true, x: e.clientX, y: e.clientY};
          onDragState(true);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          onDragOrbit(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
      />

      {/* Minimal Floating Top-Left Back & Craft Title Chip (Leaves full center/left open!) */}
      <div
        className="absolute top-3 z-10 pointer-events-auto flex items-center gap-2"
        style={{left: 'max(12px, env(safe-area-inset-left))'}}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Menu"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-[#0A1322]/74 hover:bg-[#13223A] border border-sky-400/25 flex items-center justify-center text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="bg-[#0A1322]/68 border border-white/12 rounded-xl px-3 py-1.5">
          <div className="font-display text-sm font-bold text-white leading-tight">
            {craft.name}
          </div>
          <div className="text-[10px] text-sky-300 leading-tight">
            {craft.designation} · Drag 3D View · {save.credits.toLocaleString()} CR
          </div>
        </div>
      </div>

      {/* Futuristic Right-Side Slide-Out Fleet Drawer */}
      <div
        className={`fixed top-0 bottom-0 right-0 z-20 flex items-center transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-[calc(100%-34px)]'
        }`}
      >
        {/* Slide Handle Tab */}
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label={drawerOpen ? 'Hide Fleet Panel' : 'Open Fleet Panel'}
          className="pointer-events-auto w-[34px] h-20 rounded-l-xl bg-[#0B1526]/82 hover:bg-[#12223C] border border-r-0 border-sky-400/35 text-sky-300 flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          {drawerOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span className="text-[8px] font-bold tracking-widest [writing-mode:vertical-rl] rotate-180">
            FLEET
          </span>
        </button>

        {/* Translucent Drawer Body */}
        <div
          className="pointer-events-auto h-full w-[258px] sm:w-[300px] bg-[#091220]/74 border-l border-sky-400/25 flex flex-col justify-between p-3 gap-2.5 overflow-y-auto skyline-scroll"
          style={{paddingRight: 'max(12px, env(safe-area-inset-right))'}}
        >
          <div className="flex flex-col gap-2.5">
            {/* Quick Nav Shortcuts */}
            <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-white/10">
              <span className="text-[10px] font-bold tracking-widest text-sky-400">
                SHOWROOM ({save.ownedAircraftIds.length}/{AIRCRAFT_CATALOG.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenGarage}
                  className="px-2 py-1 rounded-md bg-white/8 hover:bg-white/14 text-[10px] text-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Palette className="w-3 h-3 text-sky-400" />
                  <span>Paint</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenUpgrades}
                  className="px-2 py-1 rounded-md bg-white/8 hover:bg-white/14 text-[10px] text-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Wrench className="w-3 h-3 text-sky-400" />
                  <span>Tune</span>
                </button>
              </div>
            </div>

            {/* Fleet Aircraft Cards */}
            <div className="flex flex-col gap-1.5">
              {AIRCRAFT_CATALOG.map((item) => {
                const isOwned = save.ownedAircraftIds.includes(item.id);
                const isSelected = item.id === craft.id;
                const isDailySecret = item.unlockMethod === 'daily_7day';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChoose(item.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? isDailySecret
                          ? 'bg-emerald-500/20 border-emerald-400/80'
                          : 'bg-sky-500/20 border-sky-400/80'
                        : isDailySecret
                          ? 'bg-emerald-950/30 border-emerald-400/25 hover:border-emerald-400/50'
                          : 'bg-white/5 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-display font-bold text-white truncate flex items-center gap-1">
                        {isDailySecret && <Shield className="w-3 h-3 text-emerald-400 shrink-0" />}
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span
                        className={`font-mono-num shrink-0 ml-2 ${
                          save.selectedAircraftId === item.id
                            ? 'text-sky-300 font-semibold'
                            : isOwned
                              ? 'text-slate-300'
                              : isDailySecret
                                ? 'text-emerald-300 font-semibold'
                                : 'text-amber-300'
                        }`}
                      >
                        {save.selectedAircraftId === item.id
                          ? 'Active'
                          : isOwned
                            ? 'Owned'
                            : isDailySecret
                              ? `${save.dailyLogin.claimedDays}/7 Parts`
                              : `${item.price.toLocaleString()} CR`}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{item.role}</div>
                  </button>
                );
              })}
            </div>

            {/* Compact Telemetry Bars */}
            <div className="bg-white/5 border border-white/10 rounded-lg p-2.5 flex flex-col gap-1.5">
              <p className="text-[10px] text-slate-300 leading-snug">{craft.description}</p>
              {craft.scannerOnlyRadio && (
                <div className="px-2 py-1 rounded bg-emerald-950/60 border border-emerald-400/35 text-[9px] text-emerald-200 font-medium">
                  Mil-Spec: Dark Green / Matte Black · VHF TAC-SCANNER Only (No FM)
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {(['enginePower', 'maxSpeed', 'verticalThrust', 'handling'] as UpgradeKey[]).map(
                  (k) => (
                    <div key={k}>
                      <div className="flex justify-between text-[9px] text-slate-400 mb-0.5">
                        <span>
                          {k === 'enginePower'
                            ? 'Power'
                            : k === 'maxSpeed'
                              ? 'Speed'
                              : k === 'verticalThrust'
                                ? 'VTOL'
                                : 'Handling'}
                        </span>
                        <span className="font-mono-num text-slate-100">{stats.display[k]}</span>
                      </div>
                      <div className="h-1 bg-white/15 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-400" style={{width: `${stats.display[k]}%`}} />
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* Equip / Purchase / Daily Assembly CTA */}
          <div className="pt-1">
            {equipped ? (
              <div className="min-h-[40px] w-full rounded-lg bg-sky-500/15 border border-sky-400/45 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Equipped</span>
              </div>
            ) : owned ? (
              <button
                type="button"
                onClick={() => onSelectOrBuy(craft.id)}
                className="min-h-[40px] w-full rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs tracking-wider cursor-pointer"
              >
                Equip Aircraft
              </button>
            ) : craft.unlockMethod === 'daily_7day' ? (
              <button
                type="button"
                onClick={onOpenDailyRewards}
                className="min-h-[40px] w-full rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Daily Supply Drops ({save.dailyLogin.claimedDays}/7)</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!levelMet || !canAfford}
                onClick={() => onSelectOrBuy(craft.id)}
                className={`min-h-[40px] w-full rounded-lg font-display font-bold text-xs tracking-wider flex items-center justify-center gap-1.5 ${
                  levelMet && canAfford
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800/80 text-slate-400 cursor-not-allowed'
                }`}
              >
                {!levelMet && <Lock className="w-3.5 h-3.5" />}
                <span>
                  {!levelMet
                    ? `Unlock at Level ${craft.unlockLevel}`
                    : `Buy · ${craft.price.toLocaleString()} CR`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 8: 3D AIRCRAFT GARAGE & PAINT — Futuristic Right Slide-Out Paint Drawer
 * ============================================================================ */
type CustomTab = 'paint' | 'finish' | 'skin' | 'fx' | 'interior';

interface GarageScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onOpenUpgrades: () => void;
  onApplyCustomization: (patch: Partial<AircraftCustomization>, cost: number) => void;
  onDragOrbit: (dx: number, dy: number) => void;
  onZoomOrbit: (delta: number) => void;
  onDragState: (active: boolean) => void;
  onPanelOpenChange: (open: boolean) => void;
}

export const GarageScreen: React.FC<GarageScreenProps> = ({
  save,
  onBack,
  onOpenUpgrades,
  onApplyCustomization,
  onDragOrbit,
  onZoomOrbit,
  onDragState,
  onPanelOpenChange,
}) => {
  const [tab, setTab] = useState<CustomTab>('paint');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const dragRef = useRef<{active: boolean; x: number; y: number}>({active: false, x: 0, y: 0});

  useEffect(() => {
    onPanelOpenChange(drawerOpen);
  }, [drawerOpen, onPanelOpenChange]);

  const craft =
    AIRCRAFT_CATALOG.find((a) => a.id === save.selectedAircraftId) ?? AIRCRAFT_CATALOG[0];
  const custom = save.customizations[craft.id];
  const availablePaints = craft.allowedPaints ?? PAINT_OPTIONS;
  const availableFinishes = craft.allowedFinishes
    ? FINISH_OPTIONS.filter((f) => craft.allowedFinishes!.includes(f.id))
    : FINISH_OPTIONS;
  const availableSkins = craft.allowedSkins
    ? SKIN_OPTIONS.filter((s) => craft.allowedSkins!.includes(s.id))
    : SKIN_OPTIONS;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
      {/* Unobstructed 360° Touch & Mouse Orbit Inspector */}
      <div
        className="fixed inset-0 pointer-events-auto cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = {active: true, x: e.clientX, y: e.clientY};
          onDragState(true);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          onDragOrbit(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
        onWheel={(e) => onZoomOrbit(e.deltaY)}
      />

      {/* Minimal Top-Left Back & Status Chip */}
      <div
        className="absolute top-3 z-10 pointer-events-auto flex items-center gap-2"
        style={{left: 'max(12px, env(safe-area-inset-left))'}}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Menu"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-[#0A1322]/74 hover:bg-[#13223A] border border-sky-400/25 flex items-center justify-center text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="bg-[#0A1322]/68 border border-white/12 rounded-xl px-3 py-1.5">
          <div className="font-display text-sm font-bold text-white leading-tight">
            Paint Bay · {craft.name}
          </div>
          <div className="text-[10px] text-sky-300 leading-tight">
            {custom.paintName} · {save.credits.toLocaleString()} CR
          </div>
        </div>
      </div>

      {/* Futuristic Right-Side Slide-Out Paint & Livery Drawer */}
      <div
        className={`fixed top-0 bottom-0 right-0 z-20 flex items-center transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-[calc(100%-34px)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label={drawerOpen ? 'Hide Paint Panel' : 'Open Paint Panel'}
          className="pointer-events-auto w-[34px] h-20 rounded-l-xl bg-[#0B1526]/82 hover:bg-[#12223C] border border-r-0 border-sky-400/35 text-sky-300 flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          {drawerOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span className="text-[8px] font-bold tracking-widest [writing-mode:vertical-rl] rotate-180">
            PAINT
          </span>
        </button>

        <div
          className="pointer-events-auto h-full w-[262px] sm:w-[306px] bg-[#091220]/74 border-l border-sky-400/25 flex flex-col p-3 gap-2.5 overflow-hidden"
          style={{paddingRight: 'max(12px, env(safe-area-inset-right))'}}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <span className="text-[10px] font-bold tracking-widest text-sky-400">CUSTOMIZE</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="px-2 py-1 rounded-md bg-white/8 hover:bg-white/14 text-[10px] text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <Wrench className="w-3 h-3 text-sky-400" />
                <span>Upgrades</span>
              </button>
              <button
                type="button"
                onClick={() => onApplyCustomization(getDefaultCustomization(craft), 0)}
                title="Reset to Factory Spec"
                className="p-1.5 rounded-md bg-white/8 hover:bg-white/14 text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {craft.allowedPaints && (
            <div className="px-2.5 py-1.5 rounded-lg bg-emerald-950/65 border border-emerald-400/35 text-[10px] text-emerald-200 leading-snug">
              Mil-Spec Coating Only: Tactical Dark Green or Stealth Matte Black · TAC-SCANNER Comms
            </div>
          )}

          {/* Category Selector Tabs */}
          <div className="grid grid-cols-5 gap-1 bg-white/6 p-1 rounded-lg">
            {(
              [
                ['paint', 'Paint'],
                ['finish', 'Finish'],
                ['skin', 'Skin'],
                ['fx', 'FX'],
                ['interior', 'Cabin'],
              ] as [CustomTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`min-h-[30px] rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Scrollable Compact Swatch Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto skyline-scroll grid grid-cols-2 gap-1.5 content-start pr-0.5">
            {tab === 'paint' &&
              availablePaints.map((p) => {
                const active = custom.paintHex.toLowerCase() === p.hex.toLowerCase();
                const affordable = active || save.credits >= p.cost;
                return (
                  <button
                    key={p.name}
                    type="button"
                    disabled={!affordable}
                    onClick={() =>
                      onApplyCustomization(
                        {paintHex: p.hex, paintName: p.name},
                        active ? 0 : p.cost,
                      )
                    }
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-sky-500/22 border-sky-400 text-white'
                        : affordable
                          ? 'bg-white/5 border-white/12 hover:border-white/30 text-slate-200 cursor-pointer'
                          : 'bg-white/2 border-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-white/35 shrink-0"
                      style={{backgroundColor: p.hex}}
                    />
                    <div className="text-left min-w-0">
                      <div className="text-[10px] font-semibold truncate">{p.name}</div>
                      <div className="font-mono-num text-[9px] text-slate-400">
                        {active ? 'Active' : p.cost === 0 ? 'Free' : `${p.cost} CR`}
                      </div>
                    </div>
                  </button>
                );
              })}

            {tab === 'finish' &&
              availableFinishes.map((f) => {
                const active = custom.finish === f.id;
                const affordable = active || save.credits >= f.cost;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onApplyCustomization({finish: f.id}, active ? 0 : f.cost)}
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-sky-500/22 border-sky-400 text-white'
                        : affordable
                          ? 'bg-white/5 border-white/12 hover:border-white/30 text-slate-200 cursor-pointer'
                          : 'bg-white/2 border-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[10px] font-semibold truncate">{f.name}</div>
                    <div className="font-mono-num text-[9px] text-slate-400">
                      {active ? 'Active' : f.cost === 0 ? 'Free' : `${f.cost} CR`}
                    </div>
                  </button>
                );
              })}

            {tab === 'skin' &&
              availableSkins.map((s) => {
                const active = custom.skin === s.id;
                const affordable = active || save.credits >= s.cost;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => onApplyCustomization({skin: s.id}, active ? 0 : s.cost)}
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border flex items-center gap-2 text-left transition-colors ${
                      active
                        ? 'bg-sky-500/22 border-sky-400 text-white'
                        : affordable
                          ? 'bg-white/5 border-white/12 hover:border-white/30 text-slate-200 cursor-pointer'
                          : 'bg-white/2 border-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-2.5 h-6 rounded-sm shrink-0"
                      style={{backgroundColor: s.accentHex}}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold truncate">{s.name}</div>
                      <div className="font-mono-num text-[9px] text-slate-400">
                        {active ? 'Active' : s.cost === 0 ? 'Free' : `${s.cost} CR`}
                      </div>
                    </div>
                  </button>
                );
              })}

            {tab === 'fx' &&
              THRUSTER_FX_OPTIONS.map((fx) => {
                const active = custom.thrusterFx === fx.id;
                const affordable = active || save.credits >= fx.cost;
                return (
                  <button
                    key={fx.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() =>
                      onApplyCustomization({thrusterFx: fx.id}, active ? 0 : fx.cost)
                    }
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border flex items-center gap-2 text-left transition-colors ${
                      active
                        ? 'bg-sky-500/22 border-sky-400 text-white'
                        : affordable
                          ? 'bg-white/5 border-white/12 hover:border-white/30 text-slate-200 cursor-pointer'
                          : 'bg-white/2 border-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{backgroundColor: fx.hex}}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold truncate">{fx.name}</div>
                      <div className="font-mono-num text-[9px] text-slate-400">
                        {active ? 'Active' : fx.cost === 0 ? 'Free' : `${fx.cost} CR`}
                      </div>
                    </div>
                  </button>
                );
              })}

            {tab === 'interior' &&
              INTERIOR_OPTIONS.map((intOpt) => {
                const active = custom.interior === intOpt.id;
                const affordable = active || save.credits >= intOpt.cost;
                return (
                  <button
                    key={intOpt.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() =>
                      onApplyCustomization({interior: intOpt.id}, active ? 0 : intOpt.cost)
                    }
                    className={`min-h-[44px] px-2 py-1.5 rounded-lg border flex items-center gap-2 text-left transition-colors ${
                      active
                        ? 'bg-sky-500/22 border-sky-400 text-white'
                        : affordable
                          ? 'bg-white/5 border-white/12 hover:border-white/30 text-slate-200 cursor-pointer'
                          : 'bg-white/2 border-white/6 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded border border-white/25 shrink-0"
                      style={{backgroundColor: intOpt.hex}}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold truncate">{intOpt.name}</div>
                      <div className="font-mono-num text-[9px] text-slate-400">
                        {active ? 'Active' : intOpt.cost === 0 ? 'Free' : `${intOpt.cost} CR`}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * SCREEN 9: AIRCRAFT UPGRADE SHOP — Live 3D Showroom + Right Slide-Out Drawer
 * ============================================================================ */
interface UpgradeShopProps {
  save: PlayerSaveData;
  onBack: () => void;
  onPurchaseUpgrade: (key: UpgradeKey, cost: number) => void;
  onDragOrbit: (dx: number, dy: number) => void;
  onDragState: (active: boolean) => void;
  onPanelOpenChange: (open: boolean) => void;
}

export const UpgradeShopScreen: React.FC<UpgradeShopProps> = ({
  save,
  onBack,
  onPurchaseUpgrade,
  onDragOrbit,
  onDragState,
  onPanelOpenChange,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const dragRef = useRef<{active: boolean; x: number; y: number}>({active: false, x: 0, y: 0});

  useEffect(() => {
    onPanelOpenChange(drawerOpen);
  }, [drawerOpen, onPanelOpenChange]);

  const craft =
    AIRCRAFT_CATALOG.find((a) => a.id === save.selectedAircraftId) ?? AIRCRAFT_CATALOG[0];
  const levels = save.upgrades[craft.id];
  const currentStats = computeEffectiveStats(craft.id, levels);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
      {/* Live 3D Aircraft Inspector behind Translucent Drawer */}
      <div
        className="fixed inset-0 pointer-events-auto cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current = {active: true, x: e.clientX, y: e.clientY};
          onDragState(true);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          onDragOrbit(e.clientX - dragRef.current.x, e.clientY - dragRef.current.y);
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
          onDragState(false);
        }}
      />

      {/* Minimal Top-Left Back & Credits Chip */}
      <div
        className="absolute top-3 z-10 pointer-events-auto flex items-center gap-2"
        style={{left: 'max(12px, env(safe-area-inset-left))'}}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Menu"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-[#0A1322]/74 hover:bg-[#13223A] border border-sky-400/25 flex items-center justify-center text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="bg-[#0A1322]/68 border border-white/12 rounded-xl px-3 py-1.5">
          <div className="font-display text-sm font-bold text-white leading-tight">
            Upgrades · {craft.name}
          </div>
          <div className="text-[10px] text-sky-300 font-mono-num leading-tight">
            {save.credits.toLocaleString()} CR Available
          </div>
        </div>
      </div>

      {/* Futuristic Right-Side Slide-Out Upgrade Drawer */}
      <div
        className={`fixed top-0 bottom-0 right-0 z-20 flex items-center transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-[calc(100%-34px)]'
        }`}
      >
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label={drawerOpen ? 'Hide Upgrades Panel' : 'Open Upgrades Panel'}
          className="pointer-events-auto w-[34px] h-20 rounded-l-xl bg-[#0B1526]/82 hover:bg-[#12223C] border border-r-0 border-sky-400/35 text-sky-300 flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          {drawerOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span className="text-[8px] font-bold tracking-widest [writing-mode:vertical-rl] rotate-180">
            TUNE
          </span>
        </button>

        <div
          className="pointer-events-auto h-full w-[274px] sm:w-[320px] bg-[#091220]/76 border-l border-sky-400/25 flex flex-col p-3 gap-2 overflow-hidden"
          style={{paddingRight: 'max(12px, env(safe-area-inset-right))'}}
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-[10px] font-bold tracking-widest text-sky-400">
              PERFORMANCE TUNING
            </span>
            <span className="font-mono-num text-[11px] font-bold text-white">
              {save.credits.toLocaleString()} CR
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto skyline-scroll flex flex-col gap-2 pr-0.5">
            {UPGRADE_CATALOG.map((u) => {
              const lvl = levels[u.key] ?? 0;
              const maxed = lvl >= u.maxLevel;
              const cost = maxed ? 0 : getUpgradeCost(u, lvl);
              const canBuy = !maxed && save.credits >= cost;
              const curVal = currentStats.display[u.key];
              const nextStats = maxed
                ? currentStats
                : computeEffectiveStats(craft.id, {...levels, [u.key]: lvl + 1});
              const nextVal = nextStats.display[u.key];

              return (
                <div
                  key={u.key}
                  className="bg-white/5 border border-white/10 rounded-lg p-2.5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xs font-bold text-white">{u.label}</h2>
                    <span className="font-mono-num text-[10px] text-sky-300">
                      T{lvl}/{u.maxLevel} · {curVal}
                      {!maxed && <span className="text-sky-400"> → {nextVal}</span>}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1">
                    {Array.from({length: u.maxLevel}).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1 rounded-sm ${
                          idx < lvl ? 'bg-sky-400' : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onPurchaseUpgrade(u.key, cost)}
                    className={`min-h-[34px] w-full rounded-md font-display font-bold text-[11px] tracking-wider transition-colors ${
                      maxed
                        ? 'bg-white/8 text-slate-400 cursor-default'
                        : canBuy
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'Maxed Out' : `Upgrade · ${cost.toLocaleString()} CR`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
