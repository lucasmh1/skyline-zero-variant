export type ScreenId =
  | 'splash'
  | 'main_menu'
  | 'aircraft_select'
  | 'mission_select'
  | 'flight'
  | 'pause'
  | 'mission_complete'
  | 'garage'
  | 'upgrades'
  | 'progression';

export type CameraMode = 'chase' | 'cockpit' | 'cinematic';
export type ChaseDistance = 'near' | 'medium' | 'far';
export type TimeOfDay = 'dawn' | 'day' | 'sunset' | 'night';
export type ActiveWeather = 'clear' | 'light_rain' | 'overcast_fog';
export type WeatherMode = 'auto' | ActiveWeather;
export type RadioStationId =
  | 'off'
  | 'vice_pulse'
  | 'coastline_drift'
  | 'aurelia_noir'
  | 'iron_horizon'
  | 'metro_bass'
  | 'canyon_gold'
  | 'talk_radio';
export type ScannerChannelId = 'metro_tac' | 'air_patrol' | 'harbor_sec' | 'off';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ControlsMode = 'beginner' | 'pro';

export type UpgradeKey =
  | 'enginePower'
  | 'maxSpeed'
  | 'verticalThrust'
  | 'handling'
  | 'boostCapacity'
  | 'energyCapacity'
  | 'armor'
  | 'efficiency';

export type UpgradeLevels = Record<UpgradeKey, number>;

export type FinishId = 'satin' | 'metallic' | 'chrome' | 'carbon';
export type SkinId = 'executive' | 'aero_stripe' | 'apex_racing' | 'coastal_guard' | 'stealth_grid';
export type ThrusterFxId = 'cryo_blue' | 'pure_white' | 'solar_amber' | 'plasma_violet' | 'emerald_pulse';
export type InteriorId = 'obsidian_leather' | 'ivory_cream' | 'saddle_tan' | 'carbon_sport';

export interface AircraftCustomization {
  paintHex: string;
  paintName: string;
  finish: FinishId;
  skin: SkinId;
  thrusterFx: ThrusterFxId;
  interior: InteriorId;
}

export interface AircraftBaseStats {
  enginePower: number; // 0-100 display scale
  maxSpeed: number; // m/s (also converted to knots/kmh on HUD)
  verticalThrust: number; // 0-100 display scale
  handling: number; // 0-100 display scale
  boostCapacity: number; // seconds of boost
  energyCapacity: number; // 0-100 display scale
  armor: number; // max hull points
  efficiency: number; // 0-100 display scale
}

export type AircraftFrameType =
  | 'vanguard'
  | 'eclipse'
  | 'valkyrie'
  | 'apex'
  | 'kestrel'
  | 'stealth';

export type DiscoveryCategory = 'easter_egg' | 'landmark' | 'stunt_spot';

export interface DiscoveryDefinition {
  id: string;
  title: string;
  district: string;
  category: DiscoveryCategory;
  hint: string;
  description: string;
  position: [number, number, number];
  radius: number;
  creditReward: number;
  xpReward: number;
  dynamicTarget?: 'ufo';
}

export type DispatchEventKind = 'medevac' | 'sea_rescue' | 'ufo_intercept' | 'storm_recon';

/** Compact sampled ghost trajectory keyframe: [t, x, y, z, qx, qy, qz, qw] */
export type GhostFrame = [number, number, number, number, number, number, number, number];

export interface PaintSwatchSpec {
  name: string;
  hex: string;
  cost: number;
}

export interface AircraftSpec {
  id: string;
  name: string;
  designation: string;
  role: string;
  description: string;
  price: number;
  unlockLevel: number;
  unlockMethod?: 'credits' | 'daily_7day';
  frameType: AircraftFrameType;
  defaultPaintHex: string;
  defaultPaintName: string;
  defaultThrusterFx: ThrusterFxId;
  allowedPaints?: PaintSwatchSpec[];
  allowedFinishes?: FinishId[];
  allowedSkins?: SkinId[];
  scannerOnlyRadio?: boolean;
  baseStats: AircraftBaseStats;
}

export interface DailyRewardDay {
  day: number; // 1..7
  credits: number;
  partId: string;
  partName: string;
  partCode: string;
  partDesc: string;
}

export interface DailyLoginState {
  claimedDays: number; // 0..7
  lastClaimDate: string | null; // YYYY-MM-DD local date
  collectedPartIds: string[];
  secretCraftUnlocked: boolean;
}

export interface EffectiveFlightStats {
  acceleration: number; // m/s^2 forward thrust
  maxSpeed: number; // m/s max forward speed
  maxVerticalSpeed: number; // m/s max climb/descend
  verticalAccel: number; // m/s^2 vertical thrust
  pitchRate: number; // rad/s
  yawRate: number; // rad/s
  rollRate: number; // rad/s
  boostMultiplier: number; // speed multiplier during boost
  boostDrainRate: number; // energy % per second
  energyRegenRate: number; // energy % per second
  maxArmor: number; // hull points
  dragFactor: number; // lower = better efficiency
  display: Record<UpgradeKey, number>; // 0-100 normalized for UI bars
}

export interface LandingPad {
  id: string;
  name: string;
  district: string;
  position: [number, number, number];
  radius: number;
  heading: number;
}

export type MissionType =
  | 'cargo_delivery'
  | 'checkpoint_challenge'
  | 'precision_landing'
  | 'passenger_transport'
  | 'time_trial'
  | 'obstacle_challenge'
  | 'free_flight';

export type ObstacleGateStyle =
  | 'pylon_gate'
  | 'high_bar'
  | 'low_bar'
  | 'slalom_left'
  | 'slalom_right';

export interface MissionWaypoint {
  id: string;
  label: string;
  position: [number, number, number];
  radius: number;
  kind: 'ring' | 'pad_pickup' | 'pad_deliver' | 'pad_land';
  padId?: string;
  obstacleStyle?: ObstacleGateStyle;
}

export interface MissionDefinition {
  id: string;
  index: number;
  type: MissionType;
  title: string;
  subtitle: string;
  district: string;
  difficulty: 'Standard' | 'Advanced' | 'Expert' | 'Open';
  briefing: string;
  objectives: string[];
  startPadId: string;
  destinationLabel: string;
  timeLimitSec: number; // 0 for untimed / free flight
  parTimeSec: number; // gold medal target
  creditReward: number;
  xpReward: number;
  timeOfDay: TimeOfDay;
  weather?: ActiveWeather;
  waypoints: MissionWaypoint[];
}

export interface ChallengeHighScoreEntry {
  id: string;
  callsign: string;
  score: number;
  timeSec: number;
  grade: 'S' | 'A' | 'B' | 'C';
  aircraftId: string;
  aircraftName: string;
  cleanRun: boolean;
  dateIso: string;
}

export interface MissionResult {
  missionId: string;
  missionTitle: string;
  missionType: MissionType;
  success: boolean;
  failReason?: string;
  elapsedSec: number;
  timeRemainingSec: number;
  score: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  creditsEarned: number;
  xpEarned: number;
  firstClearBonus: number;
  precisionScore: number; // 0-100
  comfortScore: number; // 0-100
  leveledUp: boolean;
  newLevel: number;
  isNewHighScore?: boolean;
  isNewBestTime?: boolean;
  leaderboardRank?: number | null;
  collisionsCount?: number;
  maxStreak?: number;
  penaltySec?: number;
}

export type AerobaticManeuverType = 'loop' | 'roll_left' | 'roll_right';

export interface FlightControlsInput {
  stickX: number; // -1 left, +1 right (yaw / roll)
  stickY: number; // -1 pitch down/forward, +1 pitch up/back
  yawInput?: number; // -1 yaw left, +1 yaw right (optional rudder for full-control military craft)
  throttle: number; // -0.35 reverse/brake .. 0 .. 1.0 full forward
  verticalThrust: number; // -1 descend .. 0 hover .. +1 ascend
  brake: boolean;
  boost: boolean;
  landingAssist: boolean;
}

export interface TelemetrySnapshot {
  speedKmh: number;
  altitudeM: number;
  verticalSpeedMs: number;
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  throttlePct: number;
  boostEnergyPct: number;
  hullPct: number;
  isLanded: boolean;
  isBoosting: boolean;
  landingAssistActive: boolean;
  isAerobatic: boolean;
  isInverted: boolean;
  activeManeuver: AerobaticManeuverType | null;
  nearestPadName: string | null;
  nearestPadDistM: number;
  aircraftX: number;
  aircraftZ: number;
  // Mission live telemetry
  missionActive: boolean;
  missionTitle: string;
  missionType: MissionType;
  objectiveText: string;
  waypointIndex: number;
  waypointTotal: number;
  waypointDistM: number;
  waypointBearingDeg: number; // relative to aircraft heading (-180..180)
  waypointScreenX: number; // 0..1 NDC projected
  waypointScreenY: number; // 0..1 NDC projected
  waypointVisible: boolean;
  timeRemainingSec: number;
  elapsedSec: number;
  comfortPct: number;
  cargoLoaded: boolean;
  challengeScore: number;
  challengeStreak: number;
  challengePenaltySec: number;
  challengeBestScore: number;
  fps: number;
  activeWeather: ActiveWeather;
  visibilityKm: number;
  flightEfficiencyPct: number;
  weatherDragPenaltyPct: number;
  missionWaypoints: {id: string; x: number; z: number; kind: MissionWaypoint['kind']}[];
  // Stunt & Proximity Combo live HUD
  stuntScore: number;
  stuntMultiplier: number;
  stuntLabel: string;
  stuntTimerPct: number;
  // Live Free-Flight Radio Dispatch event
  dispatchActive: boolean;
  dispatchKind: DispatchEventKind | null;
  dispatchTitle: string;
  dispatchObjective: string;
  dispatchDistM: number;
  dispatchTimeLeft: number;
  dispatchCanDropFlare: boolean;
  dispatchScreenX: number;
  dispatchScreenY: number;
  dispatchVisible: boolean;
  // Obstacle Course Ghost Racer split
  ghostActive: boolean;
  ghostDeltaSec: number | null;
  // Pilot's Passport progress
  discoveredCount: number;
  totalDiscoveries: number;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  controlsMode: ControlsMode;
  timeOfDay: TimeOfDay;
  dynamicTimeCycle: boolean;
  weatherMode: WeatherMode;
  chaseDistance: ChaseDistance;
  masterVolume: number; // 0..1
  engineVolume: number; // 0..1
  sfxVolume: number; // 0..1
  radioVolume: number; // 0..1
  radioStation: RadioStationId;
  muted: boolean;
  invertPitch: boolean;
  tiltSteering: boolean;
  tiltSensitivity: number; // 0.6..1.8
  invertTiltPitch: boolean;
  hapticsEnabled: boolean;
  showFps: boolean;
}

export interface MissionRecord {
  completed: boolean;
  bestScore: number;
  bestTimeSec: number | null;
  bestGrade: 'S' | 'A' | 'B' | 'C' | null;
  completions: number;
}

export interface PlayerStats {
  totalFlightSec: number;
  totalDistanceKm: number;
  missionsCompleted: number;
  perfectLandings: number;
  ringsCleared: number;
  totalCreditsEarned: number;
  dispatchesCompleted: number;
  bestStuntCombo: number;
}

export interface PlayerSaveData {
  version: number;
  callsign: string;
  credits: number;
  xp: number;
  level: number;
  selectedAircraftId: string;
  ownedAircraftIds: string[];
  upgrades: Record<string, UpgradeLevels>;
  customizations: Record<string, AircraftCustomization>;
  missionRecords: Record<string, MissionRecord>;
  challengeHighScores: Record<string, ChallengeHighScoreEntry[]>;
  discoveredIds: string[];
  courseGhosts: Record<string, GhostFrame[]>;
  dailyLogin: DailyLoginState;
  settings: GameSettings;
  stats: PlayerStats;
}

declare global {
  interface Window {
    SkylineAndroid?: {
      saveData: (json: string) => void;
      loadData: () => string;
      vibrate: (durationMs: number) => void;
      vibrateAmplitude?: (durationMs: number, amplitude: number) => void;
      vibrateWaveform?: (timingsCsv: string, amplitudesCsv: string) => void;
      cancelHaptics?: () => void;
      exitApp: () => void;
      isAndroidNative: () => boolean;
    };
    SkylineGameHooks?: {
      onBackPressed: () => boolean;
      onAppPause: () => void;
      onAppResume: () => void;
    };
  }
}
