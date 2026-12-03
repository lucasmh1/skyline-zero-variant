import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  LocateFixed,
  Maximize2,
  Navigation,
  ShieldAlert,
  Terminal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {LANDING_PADS} from '../data/catalog';
import type {TelemetrySnapshot} from '../types';

interface TacticalMapProps {
  telemetry: TelemetrySnapshot;
  expanded: boolean;
  onToggleExpand: () => void;
  onActivateGodMode?: () => void;
  onAccessDenied?: () => void;
}

// Expanded 4.8km x 4.8km frontier world bounds mapped neatly into a 200x200 SVG tactical space
const MAP_MIN_X = -2380;
const MAP_MAX_X = 2380;
const MAP_MIN_Z = -2380;
const MAP_MAX_Z = 2380;

function toMapX(wx: number): number {
  return ((wx - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)) * 200;
}

function toMapY(wz: number): number {
  return ((wz - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)) * 200;
}

function computeBearingDeg(fromX: number, fromZ: number, toX: number, toZ: number): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  return Math.round(((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360);
}

// Architectural landmark dots across Downtown Core & Northern Helios Tech Peninsula
const SKYLINE_TOWERS: [number, number][] = [
  [-120, -170],
  [-80, -120],
  [-30, -160],
  [25, -135],
  [-155, -75],
  [-95, -45],
  [-20, -65],
  [48, -45],
  [-140, 25],
  [-65, 55],
  [12, 35],
  [60, 85],
  // Helios Tech Peninsula towers
  [-260, -540],
  [-140, -560],
  [-45, -590],
  [-290, -680],
  [-120, -710],
  [35, -670],
];

const WIND_FARM_DOTS: [number, number][] = [
  [340, 445],
  [435, 425],
  [545, 435],
  [650, 455],
  [355, 520],
  [445, 570],
  [590, 585],
  [665, 565],
  [395, 670],
  [485, 685],
  [580, 695],
  [665, 680],
];

function CoastalGeographySvg({
  telemetry,
  detailed,
  zoomed,
  selectedPadId,
  onSelectPad,
}: {
  telemetry: TelemetrySnapshot;
  detailed: boolean;
  zoomed?: boolean;
  selectedPadId?: string | null;
  onSelectPad?: (padId: string) => void;
}) {
  const px = toMapX(telemetry.aircraftX);
  const py = toMapY(telemetry.aircraftZ);

  // Active mission route points
  const routePoints = telemetry.missionWaypoints
    .slice(telemetry.waypointIndex)
    .map((wp) => ({
      ...wp,
      mx: toMapX(wp.x),
      my: toMapY(wp.z),
    }));

  const polyStr =
    routePoints.length > 0
      ? [
          `${px.toFixed(1)},${py.toFixed(1)}`,
          ...routePoints.map((r) => `${r.mx.toFixed(1)},${r.my.toFixed(1)}`),
        ].join(' ')
      : '';

  // Dynamic viewBox: 1x full city overview OR 2x aircraft-centered tactical radar zoom
  let viewBox = '0 0 200 200';
  if (detailed && zoomed) {
    const size = 96;
    const vx = Math.max(0, Math.min(200 - size, px - size / 2));
    const vy = Math.max(0, Math.min(200 - size, py - size / 2));
    viewBox = `${vx.toFixed(1)} ${vy.toFixed(1)} ${size} ${size}`;
  }

  const selectedPad = selectedPadId
    ? LANDING_PADS.find((p) => p.id === selectedPadId) ?? null
    : null;

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full block select-none"
    >
      {/* Ocean Base */}
      <rect x="0" y="0" width="200" height="200" fill="#082036" />

      {/* Subtle Coastal Bathymetry Shelf */}
      <polygon
        points={`0,0 ${toMapX(210)},0 ${toMapX(210)},${toMapY(290)} ${toMapX(200)},${toMapY(445)} ${toMapX(85)},${toMapY(680)} 0,${toMapY(740)}`}
        fill="#0D2C48"
      />

      {/* Tactical Coordinate Grid */}
      {[25, 50, 75, 100, 125, 150, 175].map((v) => (
        <g key={v} stroke="rgba(148,163,184,0.11)" strokeWidth={v % 50 === 0 ? '0.6' : '0.35'}>
          <line x1={v} y1="0" x2={v} y2="200" />
          <line x1="0" y1={v} x2="200" y2={v} />
        </g>
      ))}

      {/* Aurelia Expanded Mainland Polygon (Downtown + Helios North Peninsula + West Highlands) */}
      <polygon
        points={`0,0 ${toMapX(160)},0 ${toMapX(160)},${toMapY(270)} ${toMapX(170)},${toMapY(285)} ${toMapX(170)},${toMapY(425)} ${toMapX(55)},${toMapY(425)} ${toMapX(55)},${toMapY(660)} 0,${toMapY(660)}`}
        fill="#19283D"
        stroke="#385374"
        strokeWidth="1.0"
      />

      {/* Sierra Ridge Observatory Highland Plateau (West) */}
      <ellipse
        cx={toMapX(-715)}
        cy={toMapY(-95)}
        rx="16"
        ry="15"
        fill="#223747"
        stroke="#4E6F88"
        strokeWidth="0.9"
      />

      {/* Emerald Key Resort Island (East Azure Bay) */}
      <ellipse
        cx={toMapX(685)}
        cy={toMapY(-55)}
        rx="16"
        ry="23"
        fill="#14445B"
        opacity="0.7"
      />
      <ellipse
        cx={toMapX(685)}
        cy={toMapY(-55)}
        rx="12.5"
        ry="18.5"
        fill="#24403B"
        stroke="#628C75"
        strokeWidth="0.9"
      />

      {/* North Point Lighthouse Islet */}
      <circle
        cx={toMapX(340)}
        cy={toMapY(-670)}
        r="2.8"
        fill="#274740"
        stroke="#F59E0B"
        strokeWidth="0.6"
      />

      {/* USS Vanguard Offshore Naval Aircraft Carrier (East Ocean) */}
      <g transform={`translate(${toMapX(1280)}, ${toMapY(260)})`}>
        <rect x="-3.2" y="-9.5" width="6.4" height="19" rx="1" fill="#334155" stroke="#94A3B8" strokeWidth="0.7" />
        <line x1="-0.6" y1="-8" x2="-0.6" y2="8" stroke="#FACC15" strokeWidth="0.6" strokeDasharray="1.5 1.2" />
        <rect x="1.5" y="-3.5" width="1.5" height="4.2" fill="#CBD5E1" />
      </g>

      {/* Southwest Red-Rock Canyon & Hydro Dam + Reservoir */}
      <g>
        <ellipse cx={toMapX(-1180)} cy={toMapY(745)} rx="11" ry="8" fill="#6E3629" stroke="#C96F49" strokeWidth="0.7" />
        <ellipse cx={toMapX(-1170)} cy={toMapY(1100)} rx="11.5" ry="8.5" fill="#6E3629" stroke="#C96F49" strokeWidth="0.7" />
        <rect
          x={toMapX(-1460)}
          y={toMapY(790)}
          width={toMapX(-1190) - toMapX(-1460)}
          height={toMapY(1050) - toMapY(790)}
          rx="2"
          fill="#0E6490"
          stroke="#38BDF8"
          strokeWidth="0.5"
        />
        <rect
          x={toMapX(-1210)}
          y={toMapY(805)}
          width={toMapX(-1150) - toMapX(-1210)}
          height={toMapY(1035) - toMapY(805)}
          fill="#94A3B8"
          stroke="#E2E8F0"
          strokeWidth="0.6"
        />
      </g>

      {/* Northern Snow-Peak Radar Base Massif */}
      <g>
        <ellipse
          cx={toMapX(-880)}
          cy={toMapY(-1240)}
          rx="11"
          ry="9.5"
          fill="#334155"
          stroke="#94A3B8"
          strokeWidth="0.7"
        />
        <ellipse
          cx={toMapX(-880)}
          cy={toMapY(-1240)}
          rx="5.8"
          ry="5"
          fill="#CBD5E1"
          opacity="0.85"
        />
      </g>

      {/* Southeast Titan Offshore Oil Rig */}
      <g transform={`translate(${toMapX(1880)}, ${toMapY(1460)})`}>
        <rect x="-4.2" y="-4.2" width="8.4" height="8.4" rx="1" fill="#334155" stroke="#F59E0B" strokeWidth="0.8" />
        <circle cx="3.2" cy="3.0" r="1.4" fill="#FB923C" />
      </g>

      {/* Northeast Palm Cape Resort Peninsula */}
      <g>
        <ellipse
          cx={toMapX(1720)}
          cy={toMapY(-1420)}
          rx="9.5"
          ry="10.5"
          fill="#14445B"
          opacity="0.7"
        />
        <ellipse
          cx={toMapX(1720)}
          cy={toMapY(-1420)}
          rx="7.2"
          ry="8.2"
          fill="#26473D"
          stroke="#68A382"
          strokeWidth="0.8"
        />
      </g>

      {/* Far-West Mojave Aerospace Proving Grounds Mesa & Runway */}
      <g>
        <ellipse
          cx={toMapX(-1920)}
          cy={toMapY(-260)}
          rx="12.5"
          ry="13"
          fill="#6E3B2A"
          stroke="#D49B72"
          strokeWidth="0.8"
        />
        <rect
          x={toMapX(-1900)}
          y={toMapY(-410)}
          width={Math.max(1.8, toMapX(-1855) - toMapX(-1900))}
          height={toMapY(-110) - toMapY(-410)}
          fill="#1E293B"
          stroke="#94A3B8"
          strokeWidth="0.45"
        />
      </g>

      {/* Golden Sandy Coastline Strip */}
      <rect
        x={toMapX(152)}
        y={toMapY(-840)}
        width={toMapX(182) - toMapX(152)}
        height={toMapY(380) - toMapY(-840)}
        fill="#4E483C"
        opacity="0.76"
      />

      {/* Helios Tech Peninsula Footprint */}
      <rect
        x={toMapX(-380)}
        y={toMapY(-790)}
        width={toMapX(110) - toMapX(-380)}
        height={toMapY(-340) - toMapY(-790)}
        fill="rgba(45,212,191,0.07)"
        stroke="rgba(45,212,191,0.24)"
        strokeWidth="0.65"
        rx="2.5"
      />

      {/* Downtown Core District Footprint */}
      <rect
        x={toMapX(-230)}
        y={toMapY(-270)}
        width={toMapX(100) - toMapX(-230)}
        height={toMapY(190) - toMapY(-270)}
        fill="rgba(56,189,248,0.07)"
        stroke="rgba(56,189,248,0.22)"
        strokeWidth="0.65"
        rx="2.5"
      />

      {/* Aurelia Palms Coastal Residential Estates (3D Homes & Pools District) */}
      <rect
        x={toMapX(-240)}
        y={toMapY(350)}
        width={toMapX(115) - toMapX(-240)}
        height={toMapY(595) - toMapY(350)}
        fill="rgba(34,211,238,0.06)"
        stroke="rgba(45,212,191,0.24)"
        strokeWidth="0.55"
        rx="2.0"
      />

      {/* Architectural Tower Footprints */}
      {detailed &&
        SKYLINE_TOWERS.map(([tx, tz], idx) => (
          <rect
            key={idx}
            x={toMapX(tx) - 1.4}
            y={toMapY(tz) - 1.4}
            width="2.8"
            height="2.8"
            rx="0.5"
            fill="rgba(148,163,184,0.26)"
            stroke="rgba(186,230,253,0.24)"
            strokeWidth="0.3"
          />
        ))}

      {/* South Bay Offshore Wind Farm Turbine Markers */}
      {WIND_FARM_DOTS.map(([wx, wz], idx) => (
        <g key={`wf-${idx}`} transform={`translate(${toMapX(wx)}, ${toMapY(wz)})`}>
          <circle r={detailed ? 1.5 : 1.1} fill="#38BDF8" opacity="0.75" />
        </g>
      ))}

      {/* Pacifica International Airport Dual Runways */}
      <rect
        x={toMapX(-363)}
        y={toMapY(130)}
        width={toMapX(-327) - toMapX(-363)}
        height={toMapY(450) - toMapY(130)}
        fill="#2B3B50"
        stroke="#94A3B8"
        strokeWidth="0.5"
      />
      <rect
        x={toMapX(-303)}
        y={toMapY(130)}
        width={toMapX(-267) - toMapX(-303)}
        height={toMapY(450) - toMapY(130)}
        fill="#2B3B50"
        stroke="#94A3B8"
        strokeWidth="0.5"
      />

      {/* Suspension Bay Bridge (Mainland ↔ Emerald Key Island) */}
      <line
        x1={toMapX(145)}
        y1={toMapY(-310)}
        x2={toMapX(615)}
        y2={toMapY(-310)}
        stroke="#F97316"
        strokeWidth="2.0"
      />
      <circle cx={toMapX(275)} cy={toMapY(-310)} r="1.5" fill="#FDBA74" />
      <circle cx={toMapX(465)} cy={toMapY(-310)} r="1.5" fill="#FDBA74" />

      {/* Solstice Marina Causeway & Island Pier */}
      <line
        x1={toMapX(155)}
        y1={toMapY(-165)}
        x2={toMapX(235)}
        y2={toMapY(-165)}
        stroke="#64748B"
        strokeWidth="1.8"
      />
      <circle
        cx={toMapX(235)}
        cy={toMapY(-165)}
        r="4.2"
        fill="#22344D"
        stroke="#64748B"
        strokeWidth="0.8"
      />

      {/* Elevated Coastal Highway */}
      <line
        x1={toMapX(138)}
        y1={toMapY(-320)}
        x2={toMapX(138)}
        y2={toMapY(350)}
        stroke="#38BDF8"
        strokeOpacity="0.52"
        strokeWidth="1.2"
        strokeDasharray="2.5 1.8"
      />

      {/* District Labels (Full Map View) */}
      {detailed && (
        <g fill="#7C93B0" fontSize={zoomed ? '3.0' : '3.6'} fontFamily="Oxanium, sans-serif" letterSpacing="0.4">
          <text x={toMapX(-1080)} y={toMapY(-1420)} fill="#CBD5E1">
            SNOW-PEAK RADAR
          </text>
          <text x={toMapX(-350)} y={toMapY(-810)}>
            HELIOS PENINSULA
          </text>
          <text x={toMapX(-240)} y={toMapY(-145)}>
            DOWNTOWN CORE
          </text>
          <text x={toMapX(245)} y={toMapY(-360)}>
            BAY BRIDGE
          </text>
          <text x={toMapX(545)} y={toMapY(145)}>
            EMERALD KEY
          </text>
          <text x={toMapX(1060)} y={toMapY(490)} fill="#93C5FD">
            USS VANGUARD
          </text>
          <text x={toMapX(-940)} y={toMapY(-265)}>
            SIERRA RIDGE
          </text>
          <text x={toMapX(-1460)} y={toMapY(1235)} fill="#FDBA74">
            RED-ROCK DAM
          </text>
          <text x={toMapX(-480)} y={toMapY(105)}>
            PACIFICA AIRFIELD
          </text>
          <text x={toMapX(345)} y={toMapY(810)}>
            WIND FARM
          </text>
          <text x={toMapX(1520)} y={toMapY(1720)} fill="#FBBF24">
            TITAN OIL RIG
          </text>
          <text x={toMapX(1420)} y={toMapY(-1680)} fill="#6EE7B7">
            PALM CAPE
          </text>
          <text x={toMapX(-2240)} y={toMapY(-560)} fill="#FDBA74">
            MOJAVE MESA
          </text>
        </g>
      )}

      {/* Selected Pad Bearing Guide Vector */}
      {detailed && selectedPad && (
        <line
          x1={px}
          y1={py}
          x2={toMapX(selectedPad.position[0])}
          y2={toMapY(selectedPad.position[2])}
          stroke="#F59E0B"
          strokeWidth={zoomed ? '0.9' : '1.3'}
          strokeDasharray="3 2.5"
          opacity="0.9"
        />
      )}

      {/* Active Mission Flight Path Polyline */}
      {polyStr && (
        <polyline
          points={polyStr}
          fill="none"
          stroke="#38BDF8"
          strokeWidth={detailed ? (zoomed ? '1.2' : '1.7') : '1.4'}
          strokeDasharray="4 3"
          opacity="0.9"
        />
      )}

      {/* Six Named VTOL Landing Pads (Interactive in Detailed View) */}
      {LANDING_PADS.map((pad) => {
        const lx = toMapX(pad.position[0]);
        const ly = toMapY(pad.position[2]);
        const isSelected = selectedPadId === pad.id;
        return (
          <g
            key={pad.id}
            transform={`translate(${lx}, ${ly})`}
            onClick={detailed && onSelectPad ? () => onSelectPad(pad.id) : undefined}
            className={detailed ? 'cursor-pointer' : undefined}
          >
            {isSelected && (
              <circle
                r={zoomed ? 6.2 : 7.8}
                fill="rgba(245,158,11,0.18)"
                stroke="#F59E0B"
                strokeWidth="0.8"
              />
            )}
            <circle
              r={detailed ? (zoomed ? 3.4 : 4.3) : 3.2}
              fill={isSelected ? '#F59E0B' : '#0B1626'}
              stroke={isSelected ? '#FEF3C7' : '#94A3B8'}
              strokeWidth="0.9"
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={isSelected ? '#091220' : '#E2E8F0'}
              fontSize={detailed ? (zoomed ? '3.8' : '4.6') : '3.8'}
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              H
            </text>
            {detailed && (
              <text
                x={zoomed ? '5' : '6.2'}
                y="1.5"
                fill={isSelected ? '#FDE68A' : '#E2E8F0'}
                fontSize={zoomed ? '3.8' : '4.6'}
                fontWeight={isSelected ? '700' : '500'}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {pad.name}
              </text>
            )}
          </g>
        );
      })}

      {/* Mission Waypoint Diamonds */}
      {routePoints.map((wp, idx) => (
        <g key={wp.id} transform={`translate(${wp.mx}, ${wp.my})`}>
          <rect
            x={idx === 0 ? -3.4 : -2.2}
            y={idx === 0 ? -3.4 : -2.2}
            width={idx === 0 ? 6.8 : 4.4}
            height={idx === 0 ? 6.8 : 4.4}
            transform="rotate(45)"
            fill={idx === 0 ? '#38BDF8' : 'rgba(56,189,248,0.38)'}
            stroke="#F8FAFC"
            strokeWidth={idx === 0 ? '0.9' : '0.6'}
          />
          {detailed && idx === 0 && (
            <text
              x="6"
              y="-4.5"
              fill="#7DD3FC"
              fontSize={zoomed ? '3.8' : '4.8'}
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              TARGET · {telemetry.waypointDistM}m
            </text>
          )}
        </g>
      ))}

      {/* Aircraft Radar Range Rings + Heading Cone + Vector Chevron */}
      <g transform={`translate(${px}, ${py})`}>
        {detailed && (
          <>
            <circle
              r={zoomed ? 16 : 20}
              fill="none"
              stroke="rgba(56,189,248,0.22)"
              strokeWidth="0.5"
              strokeDasharray="2 2"
            />
            <circle
              r={zoomed ? 32 : 40}
              fill="none"
              stroke="rgba(56,189,248,0.12)"
              strokeWidth="0.45"
            />
          </>
        )}
        <g transform={`rotate(${telemetry.headingDeg})`}>
          {/* Forward Sensor Cone */}
          <polygon
            points="0,0 -8,-22 8,-22"
            fill="rgba(56,189,248,0.15)"
          />
          <circle r={detailed ? (zoomed ? 5.5 : 7.5) : 7.5} fill="rgba(56,189,248,0.18)" />
          <polygon
            points="0,-6.2 4.5,4.8 0,2.4 -4.5,4.8"
            fill="#F8FAFC"
            stroke="#38BDF8"
            strokeWidth="1"
          />
        </g>
      </g>
    </svg>
  );
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  telemetry,
  expanded,
  onToggleExpand,
  onActivateGodMode,
  onAccessDenied,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [selectedPadId, setSelectedPadId] = useState<string | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [overrideStatus, setOverrideStatus] = useState<'idle' | 'denied' | 'granted'>('idle');
  const [deniedPulseCount, setDeniedPulseCount] = useState(0);
  const statusTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!expanded) {
      setTerminalOpen(false);
      setCodeInput('');
      setOverrideStatus('idle');
    }
  }, [expanded]);

  useEffect(() => {
    if (terminalOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [terminalOpen]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const handleSubmitOverride = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = codeInput.trim().toLowerCase();
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }

    if (normalized === 'godmode') {
      setOverrideStatus('granted');
      setCodeInput('');
      onActivateGodMode?.();
      statusTimerRef.current = window.setTimeout(() => {
        setOverrideStatus('idle');
        setTerminalOpen(false);
      }, 2800);
    } else {
      setOverrideStatus('denied');
      setDeniedPulseCount((c) => c + 1);
      setCodeInput('');
      onAccessDenied?.();
      statusTimerRef.current = window.setTimeout(() => {
        setOverrideStatus('idle');
      }, 2400);
    }
  };

  const sortedPads = useMemo(() => {
    return LANDING_PADS.map((pad) => {
      const dist = Math.round(
        Math.hypot(
          pad.position[0] - telemetry.aircraftX,
          pad.position[2] - telemetry.aircraftZ,
        ),
      );
      const bearing = computeBearingDeg(
        telemetry.aircraftX,
        telemetry.aircraftZ,
        pad.position[0],
        pad.position[2],
      );
      return {pad, dist, bearing};
    }).sort((a, b) => a.dist - b.dist);
  }, [telemetry.aircraftX, telemetry.aircraftZ]);

  if (expanded) {
    return (
      <div
        className="fixed inset-0 z-50 pointer-events-auto bg-[#050A14]/86 flex items-center justify-center"
        style={{
          paddingTop: 'max(8px, env(safe-area-inset-top))',
          paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(10px, env(safe-area-inset-left))',
          paddingRight: 'max(10px, env(safe-area-inset-right))',
        }}
        onClick={onToggleExpand}
      >
        <div
          className="w-full max-w-4xl h-full max-h-[calc(100dvh-16px)] bg-[#091220]/96 border border-sky-400/28 rounded-xl flex flex-col overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* PINNED TOP HEADER — Always visible with clear RETURN TO FLIGHT exit button */}
          <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 bg-[#07101C]">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                  Aurelia Tactical Map
                </h2>
                <span className="hidden sm:inline text-[11px] font-mono-num text-slate-400 whitespace-nowrap">
                  HDG <span className="text-sky-300">{telemetry.headingDeg.toString().padStart(3, '0')}°</span>
                  {' · '}ALT <span className="text-white">{telemetry.altitudeM}m</span>
                  {' · '}IAS <span className="text-white">{telemetry.speedKmh} km/h</span>
                </span>
              </div>
              <div className="sm:hidden text-[10px] font-mono-num text-slate-400 truncate">
                HDG <span className="text-sky-300">{telemetry.headingDeg.toString().padStart(3, '0')}°</span>
                {' · '}ALT <span className="text-white">{telemetry.altitudeM}m</span>
                {' · '}IAS <span className="text-white">{telemetry.speedKmh} km/h</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  zoomed
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                    : 'bg-white/6 hover:bg-white/12 border-white/12 text-slate-200'
                }`}
              >
                {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                <span>{zoomed ? 'Overview' : 'Zoom 2x'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleExpand}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs tracking-wider flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Exit Map</span>
              </button>
            </div>
          </div>

          {/* LANDSCAPE SIDE-BY-SIDE BODY (Never stacks or clips on Z Fold cover/unfolded screens!) */}
          <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
            {/* Left/Center: Live Interactive Vector Radar Canvas */}
            <div className="relative flex-1 min-w-0 min-h-0 bg-[#082036] flex items-center justify-center p-1.5 sm:p-2.5 overflow-hidden">
              <CoastalGeographySvg
                telemetry={telemetry}
                detailed={true}
                zoomed={zoomed}
                selectedPadId={selectedPadId}
                onSelectPad={(id) => setSelectedPadId((cur) => (cur === id ? null : id))}
              />

              {/* Compact Top-Left North & Legend Overlay */}
              <div className="absolute top-2 left-2.5 pointer-events-none flex items-center gap-2 text-[10px] font-mono-num text-slate-300 bg-[#07101C]/82 border border-white/10 rounded-md px-2 py-0.5">
                <span className="text-sky-400 font-bold">N ↑</span>
                <span>·</span>
                <span>{zoomed ? 'LOCAL 2X' : 'CITY 1X'}</span>
                {telemetry.missionActive && (
                  <>
                    <span>·</span>
                    <span className="text-sky-300">WP {telemetry.waypointDistM}m</span>
                  </>
                )}
              </div>

              {/* Clear Pad Pin Button if user selected a pad (shifted right so bottom-left stays clean for ?) */}
              {selectedPadId && (
                <button
                  type="button"
                  onClick={() => setSelectedPadId(null)}
                  className="absolute bottom-2 right-2.5 min-h-[30px] px-2.5 py-1 rounded-md bg-[#07101C]/88 hover:bg-[#101F35] border border-amber-400/45 text-[10px] font-medium text-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Clear Pad Bearing</span>
                </button>
              )}

              {/* Hidden Bottom-Left "?" Secret Override Trigger */}
              <button
                type="button"
                aria-label="Secret Override Terminal"
                onClick={() => {
                  setOverrideStatus('idle');
                  setCodeInput('');
                  setTerminalOpen(true);
                }}
                className="absolute bottom-2 left-2 w-7 h-7 rounded-md bg-[#050C17]/55 hover:bg-[#0D1E34]/90 border border-white/10 hover:border-sky-400/40 text-slate-500/75 hover:text-sky-300 font-mono-num text-xs font-bold flex items-center justify-center cursor-pointer transition-all"
              >
                ?
              </button>

              {/* Classified Override Terminal Modal & Red-Pulse ACCESS DENIED / GODMODE Overlay */}
              {terminalOpen && (
                <div
                  className="absolute inset-0 z-30 flex items-center justify-center p-3 bg-[#040912]/82 backdrop-blur-sm"
                  onClick={() => {
                    if (overrideStatus !== 'denied') setTerminalOpen(false);
                  }}
                >
                  {/* Full-Canvas Crimson Red-Pulse Intrusion Vignette on ACCESS DENIED */}
                  {overrideStatus === 'denied' && (
                    <div
                      key={deniedPulseCount}
                      className="pointer-events-none absolute inset-0 animate-pulse bg-red-600/32 border-4 border-red-500 shadow-[inset_0_0_95px_rgba(239,68,68,0.85)]"
                    />
                  )}

                  <div
                    className={`relative w-full max-w-sm rounded-xl border p-4 shadow-2xl transition-all ${
                      overrideStatus === 'denied'
                        ? 'bg-[#21070A]/96 border-red-500 shadow-[0_0_45px_rgba(239,68,68,0.65)] animate-pulse'
                        : overrideStatus === 'granted'
                          ? 'bg-[#061C15]/96 border-emerald-400 shadow-[0_0_45px_rgba(16,185,129,0.55)]'
                          : 'bg-[#07111F]/96 border-sky-400/35'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {overrideStatus === 'denied' ? (
                          <ShieldAlert className="w-4 h-4 text-red-400 animate-bounce" />
                        ) : overrideStatus === 'granted' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Terminal className="w-4 h-4 text-sky-400" />
                        )}
                        <span
                          className={`font-mono-num text-[11px] font-bold tracking-widest ${
                            overrideStatus === 'denied'
                              ? 'text-red-300'
                              : overrideStatus === 'granted'
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                          }`}
                        >
                          {overrideStatus === 'denied'
                            ? 'SECURITY ALERT'
                            : overrideStatus === 'granted'
                              ? 'OVERRIDE ACCEPTED'
                              : 'CLASSIFIED TERMINAL'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTerminalOpen(false)}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {overrideStatus === 'denied' ? (
                      <div className="py-5 px-3 rounded-lg bg-red-950/80 border border-red-500/80 text-center">
                        <div className="font-display text-2xl font-black tracking-[0.2em] text-red-400 drop-shadow-[0_0_16px_rgba(248,113,113,0.9)]">
                          ACCESS DENIED
                        </div>
                        <div className="mt-1.5 font-mono-num text-[10px] tracking-widest text-red-200/90 uppercase">
                          Unauthorized Override Code Detected
                        </div>
                      </div>
                    ) : overrideStatus === 'granted' ? (
                      <div className="py-4 px-3 rounded-lg bg-emerald-950/75 border border-emerald-400/70 text-center">
                        <div className="font-display text-xl font-black tracking-[0.16em] text-emerald-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.85)]">
                          GODMODE ENABLED
                        </div>
                        <div className="mt-2 font-mono-num text-[10px] text-emerald-100/90 space-y-0.5">
                          <div>99,999,999 CR · LEVEL 99</div>
                          <div>ALL AIRCRAFT &amp; SPECTRE-X9 UNLOCKED</div>
                          <div>ALL FLEET UPGRADES MAXED (LV. 5)</div>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitOverride} className="space-y-3">
                        <input
                          ref={inputRef}
                          type="text"
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          onKeyDown={(e) => e.stopPropagation()}
                          placeholder="Enter access code..."
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          className="w-full px-3 py-2.5 rounded-lg bg-[#040A14] border border-sky-400/35 focus:border-sky-400 focus:outline-none font-mono-num text-sm text-white placeholder:text-slate-500 tracking-wider"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="flex-1 min-h-[38px] px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs tracking-wider cursor-pointer transition-colors"
                          >
                            AUTHORIZE
                          </button>
                          <button
                            type="button"
                            onClick={() => setTerminalOpen(false)}
                            className="min-h-[38px] px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar: Scrollable Landing Pads List with Live Bearing & Distance */}
            <div className="w-[185px] sm:w-[235px] shrink-0 border-l border-white/10 bg-[#08101C] flex flex-col min-h-0">
              <div className="shrink-0 px-2.5 py-2 border-b border-white/10 flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-wider text-sky-400">
                  VTOL PADS (TAP TO TRACK)
                </span>
                <LocateFixed className="w-3 h-3 text-slate-400" />
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto skyline-scroll divide-y divide-white/8 px-2">
                {sortedPads.map(({pad, dist, bearing}) => {
                  const active = selectedPadId === pad.id;
                  return (
                    <button
                      key={pad.id}
                      type="button"
                      onClick={() => setSelectedPadId((cur) => (cur === pad.id ? null : pad.id))}
                      className={`w-full text-left py-2 px-1.5 rounded-md my-0.5 flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        active ? 'bg-amber-500/15 border border-amber-400/40' : 'hover:bg-white/6'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-[11px] font-semibold truncate ${
                            active ? 'text-amber-200' : 'text-slate-100'
                          }`}
                        >
                          {pad.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {pad.district} · {Math.round(pad.position[1])}m
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono-num">
                        <div
                          className={`text-[11px] font-bold ${
                            active ? 'text-amber-300' : 'text-sky-400'
                          }`}
                        >
                          {dist}m
                        </div>
                        <div className="text-[9px] text-slate-400 flex items-center justify-end gap-0.5">
                          <Navigation className="w-2.5 h-2.5" />
                          <span>{bearing.toString().padStart(3, '0')}°</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Return to Flight Bar inside Sidebar too for effortless thumb exit */}
              <div className="shrink-0 p-2 border-t border-white/10 bg-[#060D18]">
                <button
                  type="button"
                  onClick={onToggleExpand}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
                  <span>Back to Flight</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compact Corner Vector Minimap (Click/Tap to expand)
  return (
    <button
      type="button"
      onClick={onToggleExpand}
      title="Tap or press M for full tactical map"
      className="pointer-events-auto group relative flex flex-col bg-[#08101C]/85 hover:bg-[#0D1A2D] border border-sky-400/20 rounded-xl p-1.5 transition-colors cursor-pointer"
    >
      <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-white/10 bg-[#082036]">
        <CoastalGeographySvg telemetry={telemetry} detailed={false} />
        <div className="absolute top-1 left-1.5 text-[9px] font-mono-num font-semibold text-sky-300">
          N
        </div>
        <div className="absolute bottom-1 right-1 p-0.5 rounded bg-[#070A0F]/80 text-slate-300 group-hover:text-sky-400">
          <Maximize2 className="w-3 h-3" />
        </div>
      </div>
      <div className="mt-1 px-1 flex items-center justify-between text-[10px] text-slate-300 w-full">
        <span className="truncate max-w-[76px]">
          {telemetry.nearestPadName ? telemetry.nearestPadName.split(' ')[0] : 'Aurelia'}
        </span>
        <span className="font-mono-num text-sky-400">{telemetry.nearestPadDistM}m</span>
      </div>
    </button>
  );
};
