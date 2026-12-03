import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {
  buildAircraftRig,
  createGhostAircraftRig,
  type AircraftRig,
  type GhostAircraftRig,
} from '../aircraft/AircraftModel';
import {AudioEngine} from '../audio/AudioEngine';
import {CameraController} from '../camera/CameraController';
import {
  AIRCRAFT_CATALOG,
  DISCOVERY_CATALOG,
  getLandingPadById,
  LANDING_PADS,
  MISSIONS,
} from '../data/catalog';
import {createGarageEnvironment, type GarageEnvHandle} from '../garage/GarageEnvironment';
import {MissionManager} from '../missions/MissionManager';
import {FlightPhysics, type WeatherFlightModifiers} from '../physics/FlightPhysics';
import type {
  ActiveWeather,
  AerobaticManeuverType,
  AircraftCustomization,
  CameraMode,
  DiscoveryDefinition,
  DispatchEventKind,
  FlightControlsInput,
  GameSettings,
  GhostFrame,
  MissionDefinition,
  MissionResult,
  PlayerSaveData,
  TelemetrySnapshot,
  TimeOfDay,
  WeatherMode,
} from '../types';
import {
  SMOKE_TRAIL_ORDER,
  type RingBoostHit,
  type SmokeTrailMode,
} from '../world/AirshowSpectacle';
import {createCoastalCityWorld, type CoastalWorldHandle} from '../world/CoastalCityWorld';
import {createProceduralTexturePack, type ProceduralTexturePack} from '../world/ProceduralTextures';
import {HapticsEngine} from './HapticsEngine';
import {computeEffectiveStats} from './SaveManager';

const WEATHER_PROFILES: Record<ActiveWeather, WeatherFlightModifiers> = {
  clear: {
    dragMultiplier: 1.0,
    energyDrainMultiplier: 1.0,
    liftFactor: 1.0,
    turbulence: 0.0,
  },
  light_rain: {
    dragMultiplier: 1.24,
    energyDrainMultiplier: 1.15,
    liftFactor: 0.96,
    turbulence: 0.42,
  },
  overcast_fog: {
    dragMultiplier: 1.38,
    energyDrainMultiplier: 1.26,
    liftFactor: 0.93,
    turbulence: 0.18,
  },
};

const WEATHER_CYCLE_ORDER: ActiveWeather[] = ['clear', 'light_rain', 'overcast_fog'];

export type EngineSceneMode = 'menu' | 'garage' | 'flight';

export interface EngineCallbacks {
  onTelemetry: (t: TelemetrySnapshot) => void;
  onMissionComplete: (res: MissionResult) => void;
  onFlightStatsDelta: (deltaSec: number, deltaKm: number, rings: number, perfectLandings: number) => void;
  onDiscoveryUnlocked?: (discovery: DiscoveryDefinition) => void;
  onStuntPayout?: (credits: number, label: string, multiplier: number) => void;
  onDispatchComplete?: (title: string, credits: number, xp: number) => void;
  onGhostRecorded?: (missionId: string, frames: GhostFrame[]) => void;
  onPhotoModeChange?: (active: boolean) => void;
  onRingBoost?: (hit: RingBoostHit) => void;
  onSmokeTrailChange?: (mode: SmokeTrailMode) => void;
  onStadiumPenalty?: () => void;
}

const _projVec = new THREE.Vector3();
const _menuPos = new THREE.Vector3(120, 46, -15);
const _menuQuat = new THREE.Quaternion();
const _ufoPos = new THREE.Vector3();
const _airshowForward = new THREE.Vector3();
const _ghostPosA = new THREE.Vector3();
const _ghostPosB = new THREE.Vector3();
const _ghostQuatA = new THREE.Quaternion();
const _ghostQuatB = new THREE.Quaternion();

const TOD_ORDER: TimeOfDay[] = ['dawn', 'day', 'sunset', 'night'];

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class SkylineEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private cityScene: THREE.Scene;
  private garageScene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private textures: ProceduralTexturePack;
  private cityWorld: CoastalWorldHandle;
  private garageEnv: GarageEnvHandle;
  private physics: FlightPhysics;
  private cameraCtrl: CameraController;
  private missionMgr: MissionManager;
  public audio: AudioEngine;
  public haptics: HapticsEngine;

  private flightAircraft: AircraftRig | null = null;
  private garageAircraft: AircraftRig | null = null;
  private ghostRig: GhostAircraftRig | null = null;
  private currentAircraftId = '';

  private callbacks: EngineCallbacks;
  private saveSnapshot: PlayerSaveData;
  private mode: EngineSceneMode = 'menu';
  private paused = false;
  private photoMode = false;
  private disposed = false;

  private frameId = 0;
  private lastFrameTime = 0;
  private elapsed = 0;
  private telemetryTimer = 0;
  private statsAccumSec = 0;
  private statsAccumKm = 0;
  private statsAccumRings = 0;
  private statsAccumLandings = 0;
  private fpsSmooth = 60;

  // Dynamic weather state machine & damped aerodynamic modifiers
  private weatherMode: WeatherMode = 'auto';
  private activeWeather: ActiveWeather = 'clear';
  private weatherCycleTimer = 0;
  private weatherCycleDuration = 45;
  private currentWeatherMods: WeatherFlightModifiers = {...WEATHER_PROFILES.clear};
  private currentFlightEfficiencyPct = 92;

  // Live Day-to-Night continuous sun cycle progress [0..4)
  private liveSunProgress = 1.0;

  // Sonic boom boost-onset tracking & stadium restricted airspace penalty cooldown
  private wasBoosting = false;
  private sonicBoomCooldown = 0;
  private stadiumPenaltyCooldown = 0;

  // Pilot's Passport (Free-Flight Discoveries & Easter Eggs)
  private discoveredSet = new Set<string>();
  private discoveryCheckTimer = 0;

  // Stunt & Proximity Combo system
  private stuntScore = 0;
  private stuntMultiplier = 1;
  private stuntLabel = '';
  private stuntTimer = 0;
  private readonly stuntMaxTimer = 4.4;
  private stuntWaveCd = 0;
  private stuntNearMissCd = 0;
  private stuntArchCd = 0;
  private stuntBridgeCd = 0;
  private stuntAeroCd = 0;
  private nearMissScanTimer = 0;

  // Live Free-Flight Radio Dispatch events
  private dispatchActive = false;
  private dispatchKind: DispatchEventKind | null = null;
  private dispatchTitle = '';
  private dispatchObjective = '';
  private dispatchTargetPos = new THREE.Vector3();
  private dispatchTargetPadId: string | null = null;
  private dispatchTimeLeft = 0;
  private dispatchCreditReward = 320;
  private dispatchXpReward = 180;
  private dispatchCooldown = 26;
  private dispatchRotationIdx = 0;

  // Obstacle Course Ghost Racer recording & holographic playback
  private ghostRecordFrames: GhostFrame[] = [];
  private ghostRecordTimer = 0;
  private ghostPlaybackFrames: GhostFrame[] | null = null;
  private ghostDeltaSec: number | null = null;

  // Touch + Phone Tilt Axis + Keyboard unified flight controls
  public touchInput: FlightControlsInput = {
    stickX: 0,
    stickY: 0,
    throttle: 0,
    verticalThrust: 0,
    brake: false,
    boost: false,
    landingAssist: false,
  };
  public tiltInput = {x: 0, y: 0};
  private keysDown = new Set<string>();
  private keyThrottle = 0;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialSave: PlayerSaveData,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.saveSnapshot = initialSave;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.36;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.applyPixelRatio(initialSave.settings.graphicsQuality);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Handle WebGL context loss gracefully
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.18, 12500);

    this.cityScene = new THREE.Scene();
    this.garageScene = new THREE.Scene();
    this.garageScene.background = new THREE.Color(0x23344d);
    this.garageScene.fog = new THREE.FogExp2(0x23344d, 0.0095);

    // Mandatory procedural RoomEnvironment for crisp metallic/glass PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cityScene.environment = envTex;
    this.garageScene.environment = envTex;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTexturePack(maxAniso);

    this.cityWorld = createCoastalCityWorld(
      this.cityScene,
      this.textures,
      initialSave.settings.timeOfDay,
      initialSave.settings.graphicsQuality,
      this.isSoftwareGl,
    );
    this.cityWorld.setLightningCallback((distanceM, intensity) => {
      if (this.paused) return;
      if (this.mode === 'flight') {
        this.audio.playThunder(distanceM, intensity);
        if (distanceM < 560) {
          this.haptics.playThunderRumble(intensity);
        }
      } else if (this.mode === 'menu') {
        this.audio.playThunder(distanceM + 260, intensity * 0.6);
      }
    });

    this.garageEnv = createGarageEnvironment(this.textures, this.isSoftwareGl);
    this.garageScene.add(this.garageEnv.group);

    this.physics = new FlightPhysics();
    this.cameraCtrl = new CameraController();
    this.cameraCtrl.chaseDistance = initialSave.settings.chaseDistance;
    this.missionMgr = new MissionManager();
    this.audio = new AudioEngine();
    this.audio.applySettings(initialSave.settings);
    this.haptics = new HapticsEngine();
    this.haptics.setEnabled(initialSave.settings.hapticsEnabled ?? true);
    this.setWeatherMode(initialSave.settings.weatherMode ?? 'auto');
    this.discoveredSet = new Set(initialSave.discoveredIds ?? []);
    this.liveSunProgress = Math.max(0, TOD_ORDER.indexOf(initialSave.settings.timeOfDay));

    this.ghostRig = createGhostAircraftRig();
    this.ghostRig.root.visible = false;
    this.cityScene.add(this.ghostRig.root);

    this.loadAircraftModel(
      initialSave.selectedAircraftId,
      initialSave.customizations[initialSave.selectedAircraftId],
    );

    // Initialize Rapier physics asynchronously with all city colliders
    void this.physics.init(this.cityWorld.colliders);

    // Pre-warm shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.cityScene, this.camera);
    }

    // Bind resize & keyboard listeners
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }

    this.lastFrameTime = performance.now();
    this.tick();
  }

  private applyPixelRatio(quality: GameSettings['graphicsQuality']): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const cap = quality === 'low' ? 1.0 : quality === 'medium' ? 1.5 : 2.0;
    this.renderer.setPixelRatio(Math.min(dpr, cap));
  }

  public syncSave(save: PlayerSaveData): void {
    const prevQuality = this.saveSnapshot.settings.graphicsQuality;
    const prevTod = this.saveSnapshot.settings.timeOfDay;
    const prevWeather = this.saveSnapshot.settings.weatherMode;
    this.saveSnapshot = save;

    if (save.settings.graphicsQuality !== prevQuality) {
      this.applyPixelRatio(save.settings.graphicsQuality);
      this.cityWorld.setQuality(save.settings.graphicsQuality);
    }
    if (save.settings.timeOfDay !== prevTod) {
      this.liveSunProgress = Math.max(0, TOD_ORDER.indexOf(save.settings.timeOfDay));
      this.cityWorld.setTimeOfDay(save.settings.timeOfDay);
    }
    if (save.settings.weatherMode !== prevWeather) {
      this.setWeatherMode(save.settings.weatherMode);
    }
    this.discoveredSet = new Set(save.discoveredIds ?? []);
    this.cameraCtrl.chaseDistance = save.settings.chaseDistance;
    this.audio.applySettings(save.settings);
    this.haptics.setEnabled(save.settings.hapticsEnabled ?? true);

    const custom = save.customizations[save.selectedAircraftId];
    if (save.selectedAircraftId !== this.currentAircraftId) {
      this.loadAircraftModel(save.selectedAircraftId, custom);
      const refreshedStats = computeEffectiveStats(
        save.selectedAircraftId,
        save.upgrades[save.selectedAircraftId],
      );
      this.physics.maxHull = refreshedStats.maxArmor;
      this.physics.hull = refreshedStats.maxArmor;
      this.physics.boostEnergy = 100;
    } else if (custom) {
      this.flightAircraft?.applyCustomization(custom);
      this.garageAircraft?.applyCustomization(custom);
      const refreshedStats = computeEffectiveStats(
        save.selectedAircraftId,
        save.upgrades[save.selectedAircraftId],
      );
      if (refreshedStats.maxArmor > this.physics.maxHull) {
        this.physics.maxHull = refreshedStats.maxArmor;
        this.physics.hull = refreshedStats.maxArmor;
        this.physics.boostEnergy = 100;
      }
    }
  }

  public previewAircraftInGarage(aircraftId: string, custom: AircraftCustomization): void {
    if (aircraftId !== this.currentAircraftId) {
      this.loadAircraftModel(aircraftId, custom);
    } else {
      this.garageAircraft?.applyCustomization(custom);
      this.flightAircraft?.applyCustomization(custom);
    }
  }

  private loadAircraftModel(aircraftId: string, custom?: AircraftCustomization): void {
    const spec = AIRCRAFT_CATALOG.find((a) => a.id === aircraftId) ?? AIRCRAFT_CATALOG[0];
    const appliedCustom = custom ?? this.saveSnapshot.customizations[spec.id];

    if (this.flightAircraft) {
      this.cityScene.remove(this.flightAircraft.root);
      this.flightAircraft.dispose();
    }
    if (this.garageAircraft) {
      this.garageEnv.turntable.remove(this.garageAircraft.root);
      this.garageAircraft.dispose();
    }

    this.flightAircraft = buildAircraftRig(spec.frameType, appliedCustom, this.isSoftwareGl);
    this.cityScene.add(this.flightAircraft.root);

    this.garageAircraft = buildAircraftRig(spec.frameType, appliedCustom, this.isSoftwareGl);
    this.garageEnv.turntable.add(this.garageAircraft.root);

    this.currentAircraftId = spec.id;
    this.audio.setScannerOnlyMode(Boolean(spec.scannerOnlyRadio));
  }

  public setSceneMode(mode: EngineSceneMode): void {
    this.mode = mode;
    if (mode !== 'flight') {
      if (this.photoMode) {
        this.photoMode = false;
        this.callbacks.onPhotoModeChange?.(false);
      }
      this.clearDispatchEvent();
      if (this.ghostRig) this.ghostRig.root.visible = false;
      this.audio.setFlightAudioActive(false);
      this.haptics.reset();
    }
    if (mode === 'garage') {
      this.cameraCtrl.resetGarageOrbit();
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.audio.setFlightAudioActive(false);
      this.haptics.cancel();
    } else if (this.mode === 'flight' && !this.photoMode) {
      this.audio.setFlightAudioActive(true);
    }
  }

  public setPhotoMode(active: boolean): void {
    if (this.mode !== 'flight') return;
    if (this.photoMode === active) return;
    this.photoMode = active;
    if (active) {
      this.cameraCtrl.enterPhotoMode(this.physics.quaternion);
      this.audio.setFlightAudioActive(false);
      this.haptics.cancel();
      this.audio.playUiClick();
    } else if (!this.paused) {
      this.audio.setFlightAudioActive(true);
      this.audio.playUiClick();
    }
    this.callbacks.onPhotoModeChange?.(active);
  }

  public isPhotoMode(): boolean {
    return this.photoMode;
  }

  public rotatePhotoCamera(dx: number, dy: number): void {
    this.cameraCtrl.rotatePhoto(dx, dy);
  }

  public zoomPhotoCamera(delta: number): void {
    this.cameraCtrl.zoomPhoto(delta);
  }

  public setPhotoFov(fov: number): void {
    this.cameraCtrl.setPhotoFov(fov);
  }

  public capturePhotoDataUrl(): string {
    // Render immediately before reading canvas so WebGL buffer is guaranteed crisp & non-blank
    this.renderer.render(this.cityScene, this.camera);
    this.audio.playCameraShutter();
    this.haptics.playCheckpoint();
    return this.renderer.domElement.toDataURL('image/png');
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraCtrl.mode = mode;
    this.audio.playUiClick();
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['chase', 'cockpit', 'cinematic'];
    const next = order[(order.indexOf(this.cameraCtrl.mode) + 1) % order.length];
    this.cameraCtrl.mode = next;
    this.audio.playUiClick();
    return next;
  }

  public isCurrentAircraftAerobatic(): boolean {
    const spec = AIRCRAFT_CATALOG.find((a) => a.id === this.saveSnapshot.selectedAircraftId);
    return spec?.frameType === 'stealth' || spec?.frameType === 'kestrel';
  }

  public triggerAerobaticManeuver(type: AerobaticManeuverType): boolean {
    if (this.mode !== 'flight' || this.paused || this.photoMode || !this.isCurrentAircraftAerobatic()) {
      return false;
    }
    const started = this.physics.triggerManeuver(type);
    if (started) {
      this.audio.playUiConfirm();
      this.haptics.playCheckpoint();
    }
    return started;
  }

  public startMission(mission: MissionDefinition): void {
    const specId = this.saveSnapshot.selectedAircraftId;
    const upgrades = this.saveSnapshot.upgrades[specId];
    const stats = computeEffectiveStats(specId, upgrades);
    const startPad = getLandingPadById(mission.startPadId);

    this.liveSunProgress = Math.max(0, TOD_ORDER.indexOf(mission.timeOfDay));
    this.cityWorld.setTimeOfDay(mission.timeOfDay);
    if (mission.weather) {
      this.activeWeather = mission.weather;
      this.weatherCycleTimer = 0;
      this.cityWorld.setWeather(mission.weather);
    } else if (this.weatherMode !== 'auto') {
      this.activeWeather = this.weatherMode;
      this.cityWorld.setWeather(this.weatherMode);
    } else {
      this.activeWeather = 'clear';
      this.weatherCycleTimer = 0;
      this.cityWorld.setWeather('clear');
    }
    this.physics.resetToPad(startPad, stats);
    this.missionMgr.start(mission);
    this.cityWorld.setMissionWaypoints(mission.waypoints, 0);

    // Reset stunt combo, live dispatch, and obstacle course ghost state
    this.stuntScore = 0;
    this.stuntMultiplier = 1;
    this.stuntLabel = '';
    this.stuntTimer = 0;
    this.wasBoosting = false;
    this.sonicBoomCooldown = 0;
    this.clearDispatchEvent();
    this.dispatchCooldown = mission.type === 'free_flight' ? 18 : 9999;

    this.ghostRecordFrames = [];
    this.ghostRecordTimer = 0;
    this.ghostDeltaSec = null;
    if (mission.type === 'obstacle_challenge') {
      const savedGhost = this.saveSnapshot.courseGhosts?.[mission.id];
      this.ghostPlaybackFrames = savedGhost && savedGhost.length >= 2 ? savedGhost : null;
      if (this.ghostRig) {
        this.ghostRig.root.visible = Boolean(this.ghostPlaybackFrames);
      }
    } else {
      this.ghostPlaybackFrames = null;
      if (this.ghostRig) this.ghostRig.root.visible = false;
    }

    this.touchInput = {
      stickX: 0,
      stickY: 0,
      throttle: 0,
      verticalThrust: 0,
      brake: false,
      boost: false,
      landingAssist: false,
    };
    this.keyThrottle = 0;

    this.cameraCtrl.snapToAircraft(this.physics.position, this.physics.quaternion);
    this.mode = 'flight';
    this.paused = false;
    if (this.photoMode) {
      this.photoMode = false;
      this.callbacks.onPhotoModeChange?.(false);
    }
    this.haptics.reset();
    const spec = AIRCRAFT_CATALOG.find((a) => a.id === specId) ?? AIRCRAFT_CATALOG[0];
    this.audio.setScannerOnlyMode(Boolean(spec.scannerOnlyRadio));
    this.audio.unlock();
    this.audio.setFlightAudioActive(true);
  }

  public startFreeFlight(): void {
    const freeMission = MISSIONS.find((m) => m.type === 'free_flight') ?? MISSIONS[MISSIONS.length - 1];
    this.startMission({
      ...freeMission,
      timeOfDay: this.saveSnapshot.settings.timeOfDay,
    });
  }

  public rotateGarageCamera(dx: number, dy: number): void {
    this.cameraCtrl.rotateGarage(dx, dy);
  }

  public zoomGarageCamera(delta: number): void {
    this.cameraCtrl.zoomGarage(delta);
  }

  public setGarageDragging(dragging: boolean): void {
    this.cameraCtrl.setGarageDrag(dragging);
  }

  public setGaragePanelOpen(open: boolean): void {
    this.cameraCtrl.setGaragePanelOpen(open);
  }

  public setTimeOfDayLive(tod: GameSettings['timeOfDay']): void {
    this.liveSunProgress = Math.max(0, TOD_ORDER.indexOf(tod));
    this.cityWorld.setTimeOfDay(tod);
  }

  public triggerNextDispatch(): void {
    if (this.mode !== 'flight' || this.missionMgr.activeMission?.type !== 'free_flight') return;
    this.spawnNextDispatchEvent();
  }

  public dropRescueFlare(): boolean {
    if (!this.dispatchActive || this.dispatchKind !== 'sea_rescue') return false;
    const dist = this.physics.position.distanceTo(this.dispatchTargetPos);
    if (dist > 85) return false;
    this.cityWorld.triggerRescueFlare(this.physics.position, this.dispatchTargetPos);
    this.audio.playFlareDrop();
    this.haptics.playCheckpoint();
    this.completeDispatchEvent();
    return true;
  }

  public getSmokeTrailMode(): SmokeTrailMode {
    return this.cityWorld.getSmokeTrailMode();
  }

  public cycleSmokeTrail(): SmokeTrailMode {
    const current = this.cityWorld.getSmokeTrailMode();
    const idx = SMOKE_TRAIL_ORDER.indexOf(current);
    const next = SMOKE_TRAIL_ORDER[(idx + 1) % SMOKE_TRAIL_ORDER.length];
    this.cityWorld.setSmokeTrailMode(next);
    this.audio.playUiClick();
    this.callbacks.onSmokeTrailChange?.(next);
    return next;
  }

  public launchFireworks(): void {
    _airshowForward.set(0, 0, -1).applyQuaternion(this.physics.quaternion).normalize();
    this.cityWorld.launchFireworksSalvo(this.physics.position, _airshowForward);
    this.audio.playUiClick();
  }

  private clearDispatchEvent(): void {
    this.dispatchActive = false;
    this.dispatchKind = null;
    this.dispatchTitle = '';
    this.dispatchObjective = '';
    this.dispatchTargetPadId = null;
    this.dispatchTimeLeft = 0;
    this.cityWorld.setDispatchBeacon(null);
  }

  private spawnNextDispatchEvent(): void {
    const kinds: DispatchEventKind[] = ['sea_rescue', 'medevac', 'ufo_intercept', 'storm_recon'];
    const kind = kinds[this.dispatchRotationIdx % kinds.length];
    this.dispatchRotationIdx++;

    this.dispatchActive = true;
    this.dispatchKind = kind;

    if (kind === 'medevac') {
      const candidateIds = ['helios_tower', 'meridian_skyport', 'observatory_ridge', 'emerald_key'];
      const chosenId = candidateIds[this.dispatchRotationIdx % candidateIds.length];
      const pad = LANDING_PADS.find((p) => p.id === chosenId) ?? LANDING_PADS[1];
      this.dispatchTitle = 'ROOFTOP MEDEVAC DISPATCH';
      this.dispatchObjective = `Touch down on ${pad.name}`;
      this.dispatchTargetPadId = pad.id;
      this.dispatchTargetPos.set(pad.position[0], pad.position[1], pad.position[2]);
      this.dispatchTimeLeft = 75;
      this.dispatchCreditReward = 340;
      this.dispatchXpReward = 190;
      this.cityWorld.setDispatchBeacon(this.dispatchTargetPos, 0xf43f5e, false);
    } else if (kind === 'sea_rescue') {
      const baySpots: [number, number, number][] = [
        [455, 1.5, -420],
        [520, 1.5, 160],
        [395, 1.5, -540],
      ];
      const spot = baySpots[this.dispatchRotationIdx % baySpots.length];
      this.dispatchTitle = 'COAST GUARD SEA RESCUE';
      this.dispatchObjective = 'Approach stranded yacht & Drop Red Flare';
      this.dispatchTargetPadId = null;
      this.dispatchTargetPos.set(spot[0], spot[1], spot[2]);
      this.dispatchTimeLeft = 85;
      this.dispatchCreditReward = 380;
      this.dispatchXpReward = 210;
      this.cityWorld.setDispatchBeacon(this.dispatchTargetPos, 0xf97316, true);
    } else if (kind === 'ufo_intercept') {
      this.cityWorld.getUfoPosition(this.dispatchTargetPos);
      this.dispatchTitle = 'AIRSPACE ANOMALY INTERCEPT';
      this.dispatchObjective = 'Close within 85m of unidentified craft';
      this.dispatchTargetPadId = null;
      this.dispatchTimeLeft = 90;
      this.dispatchCreditReward = 440;
      this.dispatchXpReward = 240;
      this.cityWorld.setDispatchBeacon(this.dispatchTargetPos, 0x22c55e, false);
    } else {
      const reconSpots: [number, number, number][] = [
        [-110, 155, -240],
        [260, 150, -180],
        [-320, 165, 140],
      ];
      const spot = reconSpots[this.dispatchRotationIdx % reconSpots.length];
      this.dispatchTitle = 'STORM-CELL WEATHER RECON';
      this.dispatchObjective = 'Fly through High-Altitude Telemetry Zone';
      this.dispatchTargetPadId = null;
      this.dispatchTargetPos.set(spot[0], spot[1], spot[2]);
      this.dispatchTimeLeft = 80;
      this.dispatchCreditReward = 350;
      this.dispatchXpReward = 195;
      this.cityWorld.setDispatchBeacon(this.dispatchTargetPos, 0x38bdf8, false);
    }

    this.audio.playDispatchAlert();
    this.haptics.playCheckpoint();
  }

  private completeDispatchEvent(): void {
    const title = this.dispatchTitle;
    const credits = this.dispatchCreditReward;
    const xp = this.dispatchXpReward;
    this.clearDispatchEvent();
    this.dispatchCooldown = 44;
    this.audio.playDispatchComplete();
    this.haptics.playLanding(0.85);
    this.launchFireworks();
    this.callbacks.onDispatchComplete?.(title, credits, xp);
  }

  public setWeatherMode(mode: WeatherMode): void {
    this.weatherMode = mode;
    if (mode !== 'auto') {
      this.activeWeather = mode;
      this.cityWorld.setWeather(mode);
    } else {
      this.weatherCycleTimer = 0;
      this.cityWorld.setWeather(this.activeWeather);
    }
  }

  public cycleWeatherLive(): ActiveWeather {
    const idx = WEATHER_CYCLE_ORDER.indexOf(this.activeWeather);
    const next = WEATHER_CYCLE_ORDER[(idx + 1) % WEATHER_CYCLE_ORDER.length];
    this.activeWeather = next;
    this.weatherCycleTimer = 0;
    this.cityWorld.setWeather(next);
    this.audio.playUiClick();
    return next;
  }

  private updateWeatherSystem(dt: number): void {
    if (this.weatherMode === 'auto') {
      this.weatherCycleTimer += dt;
      if (this.weatherCycleTimer >= this.weatherCycleDuration) {
        this.weatherCycleTimer = 0;
        const nextIdx =
          (WEATHER_CYCLE_ORDER.indexOf(this.activeWeather) + 1) % WEATHER_CYCLE_ORDER.length;
        this.activeWeather = WEATHER_CYCLE_ORDER[nextIdx];
        this.weatherCycleDuration = this.activeWeather === 'clear' ? 88 : 28;
        this.cityWorld.setWeather(this.activeWeather);
      }
    }

    const target = WEATHER_PROFILES[this.activeWeather];
    const rate = 1.6;
    this.currentWeatherMods.dragMultiplier = THREE.MathUtils.damp(
      this.currentWeatherMods.dragMultiplier,
      target.dragMultiplier,
      rate,
      dt,
    );
    this.currentWeatherMods.energyDrainMultiplier = THREE.MathUtils.damp(
      this.currentWeatherMods.energyDrainMultiplier,
      target.energyDrainMultiplier,
      rate,
      dt,
    );
    this.currentWeatherMods.liftFactor = THREE.MathUtils.damp(
      this.currentWeatherMods.liftFactor,
      target.liftFactor,
      rate,
      dt,
    );
    this.currentWeatherMods.turbulence = THREE.MathUtils.damp(
      this.currentWeatherMods.turbulence,
      target.turbulence,
      rate,
      dt,
    );
  }

  private getMergedControls(dt: number): FlightControlsInput {
    let stickX = this.touchInput.stickX;
    let stickY = this.touchInput.stickY;
    let verticalThrust = this.touchInput.verticalThrust;
    let brake = this.touchInput.brake;
    let boost = this.touchInput.boost;

    // Blend phone gyroscope / accelerometer tilt steering when enabled
    if (this.saveSnapshot.settings.tiltSteering) {
      const sens = this.saveSnapshot.settings.tiltSensitivity ?? 1.15;
      stickX += this.tiltInput.x * sens;
      stickY += this.tiltInput.y * sens;
    }

    // Keyboard flight bindings (desktop + Bluetooth Android keyboards)
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) stickX -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) stickX += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) stickY -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) stickY += 1;

    if (this.keysDown.has('Space') || this.keysDown.has('KeyR')) verticalThrust += 1;
    if (this.keysDown.has('ControlLeft') || this.keysDown.has('KeyF')) verticalThrust -= 1;

    if (this.keysDown.has('KeyQ')) {
      this.keyThrottle = Math.max(-0.25, this.keyThrottle - dt * 0.75);
    }
    if (this.keysDown.has('KeyE')) {
      this.keyThrottle = Math.min(1, this.keyThrottle + dt * 0.75);
    }
    if (this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight')) {
      boost = true;
    }
    if (this.keysDown.has('KeyB')) {
      brake = true;
      this.keyThrottle = 0;
    }

    // If user pushes W while on pad or without manual throttle, gently engage cruise throttle
    let throttle = Math.abs(this.touchInput.throttle) > 0.02 ? this.touchInput.throttle : this.keyThrottle;
    if (this.keysDown.has('KeyW') && throttle < 0.65 && Math.abs(this.touchInput.throttle) < 0.02) {
      this.keyThrottle = Math.min(0.82, this.keyThrottle + dt * 0.9);
      throttle = this.keyThrottle;
    }

    let yawInput = this.touchInput.yawInput ?? 0;
    if (this.keysDown.has('Comma')) yawInput -= 1;
    if (this.keysDown.has('Period')) yawInput += 1;

    return {
      stickX: THREE.MathUtils.clamp(stickX, -1, 1),
      stickY: THREE.MathUtils.clamp(stickY, -1, 1),
      yawInput: THREE.MathUtils.clamp(yawInput, -1, 1),
      throttle: THREE.MathUtils.clamp(throttle, -0.35, 1),
      verticalThrust: THREE.MathUtils.clamp(verticalThrust, -1, 1),
      brake,
      boost,
      landingAssist: this.touchInput.landingAssist,
    };
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    this.keysDown.add(e.code);
    if (this.mode === 'flight' && !this.paused && !this.photoMode) {
      if (e.code === 'KeyL') {
        this.touchInput.landingAssist = !this.touchInput.landingAssist;
        this.audio.playUiClick();
      } else if (e.code === 'KeyK') {
        this.cycleSmokeTrail();
      } else if (e.code === 'KeyJ') {
        this.launchFireworks();
      } else if (this.isCurrentAircraftAerobatic()) {
        if (e.code === 'KeyX') {
          this.triggerAerobaticManeuver('loop');
        } else if (e.code === 'KeyZ') {
          this.triggerAerobaticManeuver('roll_left');
        } else if (e.code === 'KeyV') {
          this.triggerAerobaticManeuver('roll_right');
        }
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.fpsSmooth = THREE.MathUtils.lerp(this.fpsSmooth, 1 / rawDt, 0.08);

    if (!this.paused) {
      this.elapsed += rawDt;
      this.updateWeatherSystem(rawDt);

      if (
        this.saveSnapshot.settings.dynamicTimeCycle &&
        !this.photoMode &&
        (this.mode === 'flight' || this.mode === 'menu')
      ) {
        // Full smooth dawn -> day -> sunset -> night -> dawn cycle (~3 minutes)
        this.liveSunProgress = (this.liveSunProgress + rawDt / 45) % 4;
        this.cityWorld.setTimeOfDayProgress(this.liveSunProgress);
      }

      if (this.mode === 'garage') {
        if (this.garageAircraft) {
          this.garageAircraft.updateVisuals({
            dt: rawDt,
            elapsed: this.elapsed,
            forwardSpeedRatio: 0.15,
            verticalEffort: 0.2,
            isBoosting: false,
            isLanded: true,
          });
        }
        this.cameraCtrl.updateGarage(this.camera, rawDt);
        this.renderer.render(this.garageScene, this.camera);
      } else if (this.mode === 'menu') {
        // Showcase the player's aircraft hovering serenely above Aurelia Bay
        if (this.flightAircraft) {
          this.flightAircraft.setCockpitView?.(false);
          _menuPos.set(
            120 + Math.sin(this.elapsed * 0.18) * 14,
            52 + Math.sin(this.elapsed * 0.9) * 1.4,
            -12 + Math.cos(this.elapsed * 0.14) * 16,
          );
          _menuQuat.setFromEuler(
            new THREE.Euler(
              Math.sin(this.elapsed * 0.5) * 0.04,
              -0.35 + Math.sin(this.elapsed * 0.18) * 0.25,
              Math.cos(this.elapsed * 0.4) * 0.08,
            ),
          );
          this.flightAircraft.root.position.copy(_menuPos);
          this.flightAircraft.root.quaternion.copy(_menuQuat);
          this.flightAircraft.updateVisuals({
            dt: rawDt,
            elapsed: this.elapsed,
            forwardSpeedRatio: 0.22,
            verticalEffort: 0.5,
            isBoosting: false,
            isLanded: false,
          });
        }
        this.cityWorld.update(rawDt, this.elapsed, _menuPos);
        this.cityWorld.updateAirshow(rawDt, this.elapsed, _menuPos, _menuQuat, 0, true);
        this.cameraCtrl.updateMenuShowcase(this.camera, _menuPos, this.elapsed, rawDt);
        this.renderer.render(this.cityScene, this.camera);
      } else if (this.mode === 'flight') {
        if (this.photoMode) {
          // Freeze aircraft physics & mission timers while letting camera orbit freely around the suspended shot
          this.cityWorld.update(rawDt * 0.2, this.elapsed, this.physics.position);
          this.cameraCtrl.updatePhotoMode(
            this.camera,
            this.flightAircraft,
            this.physics.position,
            rawDt,
          );
          this.renderer.render(this.cityScene, this.camera);
        } else {
          this.stepFlight(rawDt);
          this.renderer.render(this.cityScene, this.camera);
        }
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepFlight(dt: number): void {
    const specId = this.saveSnapshot.selectedAircraftId;
    const stats = computeEffectiveStats(specId, this.saveSnapshot.upgrades[specId]);
    const controls = this.getMergedControls(dt);
    const isAerobatic = this.isCurrentAircraftAerobatic();

    const events = this.physics.step(
      dt,
      controls,
      stats,
      this.saveSnapshot.settings.controlsMode,
      this.saveSnapshot.settings.invertPitch,
      this.currentWeatherMods,
      this.elapsed,
      isAerobatic,
    );

    // Live flight efficiency metric (combines aircraft efficiency upgrade with active weather drag & boost load)
    const baseEff = 0.62 + (stats.display.efficiency / 100) * 0.38;
    const weatherEffFactor = 1 / (this.currentWeatherMods.dragMultiplier * 0.65 + this.currentWeatherMods.energyDrainMultiplier * 0.35);
    const boostPenalty = this.physics.isBoosting ? 0.86 : 1.0;
    this.currentFlightEfficiencyPct = Math.round(
      THREE.MathUtils.clamp(baseEff * weatherEffFactor * boostPenalty * 100, 32, 100),
    );

    if (events.collided) {
      this.audio.playCollision(events.collisionSeverity);
      this.haptics.playCollision(events.collisionSeverity);
      if (events.collisionSeverity > 0.45 && this.stuntScore > 0) {
        // Hard crash breaks current unbanked stunt chain
        this.stuntScore = 0;
        this.stuntMultiplier = 1;
        this.stuntLabel = '';
        this.stuntTimer = 0;
      }
    }
    if (events.justTookOff) {
      this.audio.playLiftoff();
      this.haptics.playLiftoff();
    }
    if (events.justLanded) {
      this.audio.playTouchdown(events.landingSoftness > 0.55);
      this.haptics.playLanding(events.landingSoftness);
    }

    const speedMs = this.physics.velocity.length();
    const speedRatio = speedMs / Math.max(1, stats.maxSpeed);
    const speedKmhNow = speedMs * 3.6;

    // Immediate afterburner ignition kick + supersonic boom + pneumatic blow-off release
    this.sonicBoomCooldown = Math.max(0, this.sonicBoomCooldown - dt);
    if (this.physics.isBoosting && !this.wasBoosting) {
      this.audio.playBoostEngage(speedRatio);
      this.haptics.playLiftoff();
      if (speedKmhNow > 155 && this.sonicBoomCooldown <= 0) {
        this.audio.playSonicBoom();
        this.sonicBoomCooldown = 3.2;
      }
    } else if (!this.physics.isBoosting && this.wasBoosting) {
      this.audio.playBoostRelease();
    }
    this.wasBoosting = this.physics.isBoosting;

    // Sync Three.js aircraft transform & animated VTOL rotors
    if (this.flightAircraft) {
      this.flightAircraft.root.position.copy(this.physics.position);
      this.flightAircraft.root.quaternion.copy(this.physics.quaternion);
      this.flightAircraft.updateVisuals({
        dt,
        elapsed: this.elapsed,
        forwardSpeedRatio: speedRatio,
        verticalEffort: Math.abs(controls.verticalThrust) + (this.physics.isLanded ? 0 : 0.35),
        isBoosting: this.physics.isBoosting,
        isLanded: this.physics.isLanded,
        turnInput: THREE.MathUtils.clamp(controls.stickX + (controls.yawInput ?? 0), -1, 1),
        pitchInput: controls.stickY,
      });

      this.cameraCtrl.updateFlight(
        this.camera,
        this.flightAircraft,
        this.physics.position,
        this.physics.quaternion,
        speedRatio,
        this.physics.isBoosting,
        dt,
        this.elapsed,
        isAerobatic && !this.physics.isLanded,
      );
    }

    // Update city world animations & shadows
    this.cityWorld.update(dt, this.elapsed, this.physics.position);

    // Update Airshow Spectacle: wingtip smoke trails, interactive Aero-Boost Slipstream Rings, & aerial fireworks
    const ringBoostHit = this.cityWorld.updateAirshow(
      dt,
      this.elapsed,
      this.physics.position,
      this.physics.quaternion,
      this.physics.velocity.length(),
      this.physics.isLanded,
      () => this.audio.playFireworkBurst(),
    );
    if (ringBoostHit) {
      this.physics.boostEnergy = Math.min(100, this.physics.boostEnergy + 45);
      _airshowForward.set(0, 0, -1).applyQuaternion(this.physics.quaternion).normalize();
      this.physics.velocity.addScaledVector(_airshowForward, 20);
      this.audio.playRingBoostChime(ringBoostHit.streak);
      this.haptics.playCheckpoint();
      this.callbacks.onRingBoost?.(ringBoostHit);
    }

    // Aurelia Grand Stadium No-Landing Zone: Penalty Buzzer + PA Warning ("Please do not interfere.")
    if (this.stadiumPenaltyCooldown > 0) {
      this.stadiumPenaltyCooldown = Math.max(0, this.stadiumPenaltyCooldown - dt);
    }
    const inStadiumAirspace =
      Math.abs(this.physics.position.x - -455) <= 74 &&
      Math.abs(this.physics.position.z - -370) <= 94;
    if (inStadiumAirspace && this.physics.position.y <= 46) {
      const attemptingLanding =
        this.physics.isLanded ||
        events.collided ||
        this.physics.velocity.y < -0.6 ||
        controls.verticalThrust < -0.05 ||
        controls.landingAssist ||
        speedKmhNow < 115;
      if (attemptingLanding && this.stadiumPenaltyCooldown <= 0) {
        this.stadiumPenaltyCooldown = 7.5;
        this.physics.isLanded = false;
        if (this.physics.position.y < 43) {
          this.physics.velocity.y = Math.max(this.physics.velocity.y, 12.5);
        }
        this.audio.playStadiumPenaltyBuzzer();
        this.haptics.playCollision(0.75);
        this.callbacks.onStadiumPenalty?.();
      }
    }

    // Update continuous flight synthesis audio, weather ambience, & tactile thrust/boost haptics
    this.audio.updateFlight({
      speedRatio,
      throttle: Math.max(0, controls.throttle),
      verticalEffort: Math.abs(controls.verticalThrust),
      isBoosting: this.physics.isBoosting,
      isLanded: this.physics.isLanded,
    });
    this.audio.updateWeatherAmbience(
      this.activeWeather === 'light_rain' ? 1 : 0,
      this.activeWeather === 'overcast_fog' ? 1 : 0,
    );
    this.haptics.updateFlight({
      dt,
      isBoosting: this.physics.isBoosting,
      verticalThrust: controls.verticalThrust,
      throttle: Math.max(0, controls.throttle),
      speedRatio,
      isLanded: this.physics.isLanded,
    });

    // Advance mission objectives
    const hullPct = Math.round((this.physics.hull / Math.max(1, this.physics.maxHull)) * 100);
    const mStep = this.missionMgr.step(
      dt,
      this.physics.position,
      this.physics.isLanded,
      hullPct,
      events,
      this.saveSnapshot,
    );

    if (mStep.waypointAdvanced && this.missionMgr.activeMission) {
      this.audio.playCheckpoint(this.missionMgr.waypointIndex);
      this.haptics.playCheckpoint();
      this.cityWorld.setMissionWaypoints(
        this.missionMgr.activeMission.waypoints,
        this.missionMgr.waypointIndex,
      );
    }

    this.statsAccumSec += dt;
    this.statsAccumKm += events.distanceDeltaKm;
    this.statsAccumRings += mStep.ringsClearedDelta;
    this.statsAccumLandings += mStep.perfectLandingDelta;

    if (this.statsAccumSec >= 3.0) {
      this.callbacks.onFlightStatsDelta(
        this.statsAccumSec,
        this.statsAccumKm,
        this.statsAccumRings,
        this.statsAccumLandings,
      );
      this.statsAccumSec = 0;
      this.statsAccumKm = 0;
      this.statsAccumRings = 0;
      this.statsAccumLandings = 0;
    }

    // Update Pilot's Passport Discoveries, Stunt Combos, Live Dispatch, and Ghost Racer
    this.updateDiscoveries(dt);
    this.updateStuntCombos(dt, speedKmhNow);
    this.updateLiveDispatch(dt);
    this.updateGhostRacer(dt);

    if (mStep.result) {
      if (
        mStep.result.success &&
        this.missionMgr.activeMission?.type === 'obstacle_challenge' &&
        this.ghostRecordFrames.length >= 4
      ) {
        const missionId = this.missionMgr.activeMission.id;
        const prevBest = this.saveSnapshot.missionRecords[missionId]?.bestTimeSec ?? null;
        if (prevBest === null || mStep.result.elapsedSec <= prevBest + 0.05) {
          this.ghostRecordFrames.push([
            Number(this.missionMgr.elapsedSec.toFixed(2)),
            Number(this.physics.position.x.toFixed(2)),
            Number(this.physics.position.y.toFixed(2)),
            Number(this.physics.position.z.toFixed(2)),
            Number(this.physics.quaternion.x.toFixed(4)),
            Number(this.physics.quaternion.y.toFixed(4)),
            Number(this.physics.quaternion.z.toFixed(4)),
            Number(this.physics.quaternion.w.toFixed(4)),
          ]);
          this.audio.playGhostPb();
          this.callbacks.onGhostRecorded?.(missionId, this.ghostRecordFrames);
        }
      }
      if (mStep.result.success) {
        this.launchFireworks();
      }
      this.audio.playMissionComplete(mStep.result.success);
      this.audio.setFlightAudioActive(false);
      this.paused = true;
      this.callbacks.onMissionComplete(mStep.result);
    }

    // Emit throttled HUD telemetry (~20 Hz)
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.05) {
      this.telemetryTimer = 0;
      this.emitTelemetry(controls, hullPct);
    }
  }

  private updateDiscoveries(dt: number): void {
    this.discoveryCheckTimer += dt;
    if (this.discoveryCheckTimer < 0.22) return;
    this.discoveryCheckTimer = 0;

    const p = this.physics.position;
    for (let i = 0; i < DISCOVERY_CATALOG.length; i++) {
      const d = DISCOVERY_CATALOG[i];
      if (this.discoveredSet.has(d.id)) continue;

      let tx = d.position[0];
      let ty = d.position[1];
      let tz = d.position[2];
      if (d.dynamicTarget === 'ufo') {
        this.cityWorld.getUfoPosition(_ufoPos);
        tx = _ufoPos.x;
        ty = _ufoPos.y;
        tz = _ufoPos.z;
      }

      const dx = p.x - tx;
      const dy = p.y - ty;
      const dz = p.z - tz;
      if (dx * dx + dy * dy + dz * dz <= d.radius * d.radius) {
        this.discoveredSet.add(d.id);
        this.audio.playDiscovery();
        this.haptics.playCheckpoint();
        this.callbacks.onDiscoveryUnlocked?.(d);
        break;
      }
    }
  }

  private registerStunt(label: string, basePts: number): void {
    if (this.stuntTimer > 0) {
      this.stuntMultiplier = Math.min(8, this.stuntMultiplier + 1);
    } else {
      this.stuntMultiplier = 1;
      this.stuntScore = 0;
    }
    this.stuntScore += basePts;
    this.stuntLabel = label;
    this.stuntTimer = this.stuntMaxTimer;
    this.audio.playStuntCombo(this.stuntMultiplier);
  }

  private updateStuntCombos(dt: number, speedKmh: number): void {
    this.stuntWaveCd = Math.max(0, this.stuntWaveCd - dt);
    this.stuntNearMissCd = Math.max(0, this.stuntNearMissCd - dt);
    this.stuntArchCd = Math.max(0, this.stuntArchCd - dt);
    this.stuntBridgeCd = Math.max(0, this.stuntBridgeCd - dt);
    this.stuntAeroCd = Math.max(0, this.stuntAeroCd - dt);

    if (this.stuntTimer > 0) {
      this.stuntTimer = Math.max(0, this.stuntTimer - dt);
      if (this.stuntTimer === 0 && this.stuntScore > 0) {
        const credits = Math.max(25, Math.round(this.stuntScore * this.stuntMultiplier * 0.25));
        const finalLabel = this.stuntLabel;
        const finalMult = this.stuntMultiplier;
        this.stuntScore = 0;
        this.stuntMultiplier = 1;
        this.stuntLabel = '';
        this.callbacks.onStuntPayout?.(credits, finalLabel, finalMult);
      }
    }

    if (this.physics.isLanded) return;
    const p = this.physics.position;

    // 1. Ocean Wave Skim
    const overOpenWater = p.x > 195 || p.z < -690 || p.z > 660;
    if (overOpenWater && p.y > 1.2 && p.y < 11.5 && speedKmh > 92 && this.stuntWaveCd <= 0) {
      this.registerStunt('OCEAN WAVE SKIM', 95);
      this.stuntWaveCd = 1.7;
    }

    // 2. Emerald Sea Arch Thread
    if (this.stuntArchCd <= 0) {
      const adx = p.x - 980;
      const ady = p.y - 24;
      const adz = p.z + 1060;
      if (adx * adx + ady * ady + adz * adz < 34 * 34) {
        this.registerStunt('SEA ARCH THREAD', 260);
        this.stuntArchCd = 6.5;
      }
    }

    // 3. Suspension Bridge Underpass
    if (
      this.stuntBridgeCd <= 0 &&
      Math.abs(p.x - 365) < 42 &&
      Math.abs(p.z + 310) < 46 &&
      p.y > 4 &&
      p.y < 34
    ) {
      this.registerStunt('BRIDGE UNDERPASS', 210);
      this.stuntBridgeCd = 6.0;
    }

    // 4. Aerobatic Maneuver / Inverted Flight
    if (
      this.stuntAeroCd <= 0 &&
      (this.physics.isInverted || this.physics.activeManeuver !== null)
    ) {
      this.registerStunt(
        this.physics.activeManeuver ? 'AEROBATIC MANEUVER' : 'INVERTED FLIGHT',
        145,
      );
      this.stuntAeroCd = 2.1;
    }

    // 5. Skyscraper Near-Miss (throttled scan of tall building colliders)
    this.nearMissScanTimer += dt;
    if (this.nearMissScanTimer >= 0.16) {
      this.nearMissScanTimer = 0;
      if (speedKmh > 110 && this.stuntNearMissCd <= 0) {
        const cols = this.cityWorld.colliders;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          if (c.isPad || c.hy < 22) continue;
          if (p.y < c.cy - c.hy + 4 || p.y > c.cy + c.hy + 6) continue;
          const ox = Math.max(0, Math.abs(p.x - c.cx) - c.hx);
          const oz = Math.max(0, Math.abs(p.z - c.cz) - c.hz);
          const distSq = ox * ox + oz * oz;
          if (distSq > 0.25 && distSq < 11.5 * 11.5) {
            this.registerStunt('SKYSCRAPER NEAR-MISS', 135);
            this.stuntNearMissCd = 2.6;
            break;
          }
        }
      }
    }
  }

  private updateLiveDispatch(dt: number): void {
    if (this.missionMgr.activeMission?.type !== 'free_flight') {
      if (this.dispatchActive) this.clearDispatchEvent();
      return;
    }

    if (!this.dispatchActive) {
      this.dispatchCooldown -= dt;
      if (this.dispatchCooldown <= 0) {
        this.spawnNextDispatchEvent();
      }
      return;
    }

    this.dispatchTimeLeft = Math.max(0, this.dispatchTimeLeft - dt);
    if (this.dispatchTimeLeft <= 0) {
      this.clearDispatchEvent();
      this.dispatchCooldown = 36;
      return;
    }

    if (this.dispatchKind === 'ufo_intercept') {
      this.cityWorld.getUfoPosition(this.dispatchTargetPos);
      this.cityWorld.setDispatchBeacon(this.dispatchTargetPos, 0x22c55e, false);
      if (this.physics.position.distanceTo(this.dispatchTargetPos) <= 85) {
        this.completeDispatchEvent();
      }
    } else if (this.dispatchKind === 'medevac') {
      if (this.physics.isLanded && this.physics.nearestPad?.id === this.dispatchTargetPadId) {
        this.completeDispatchEvent();
      }
    } else if (this.dispatchKind === 'storm_recon') {
      if (this.physics.position.distanceTo(this.dispatchTargetPos) <= 52) {
        this.completeDispatchEvent();
      }
    }
  }

  private updateGhostRacer(dt: number): void {
    const active = this.missionMgr.activeMission;
    if (!active || active.type !== 'obstacle_challenge') {
      this.ghostDeltaSec = null;
      return;
    }

    // Record player's flight path at 8Hz
    this.ghostRecordTimer += dt;
    if (this.ghostRecordTimer >= 0.125 && this.ghostRecordFrames.length < 2400) {
      this.ghostRecordTimer = 0;
      this.ghostRecordFrames.push([
        Number(this.missionMgr.elapsedSec.toFixed(2)),
        Number(this.physics.position.x.toFixed(2)),
        Number(this.physics.position.y.toFixed(2)),
        Number(this.physics.position.z.toFixed(2)),
        Number(this.physics.quaternion.x.toFixed(4)),
        Number(this.physics.quaternion.y.toFixed(4)),
        Number(this.physics.quaternion.z.toFixed(4)),
        Number(this.physics.quaternion.w.toFixed(4)),
      ]);
    }

    // Playback holographic Personal Best ghost
    const frames = this.ghostPlaybackFrames;
    if (!frames || frames.length < 2 || !this.ghostRig) {
      this.ghostDeltaSec = null;
      return;
    }

    const t = this.missionMgr.elapsedSec;
    let hi = frames.length - 1;
    for (let i = 1; i < frames.length; i++) {
      if (frames[i][0] >= t) {
        hi = i;
        break;
      }
    }
    const lo = Math.max(0, hi - 1);
    const f0 = frames[lo];
    const f1 = frames[hi];
    const span = Math.max(0.001, f1[0] - f0[0]);
    const alpha = THREE.MathUtils.clamp((t - f0[0]) / span, 0, 1);

    _ghostPosA.set(f0[1], f0[2], f0[3]);
    _ghostPosB.set(f1[1], f1[2], f1[3]);
    _ghostQuatA.set(f0[4], f0[5], f0[6], f0[7]);
    _ghostQuatB.set(f1[4], f1[5], f1[6], f1[7]);

    this.ghostRig.root.position.lerpVectors(_ghostPosA, _ghostPosB, alpha);
    this.ghostRig.root.quaternion.slerpQuaternions(_ghostQuatA, _ghostQuatB, alpha);
    this.ghostRig.root.visible = true;
    this.ghostRig.update(this.elapsed);

    // Estimate split delta: find ghost frame closest to player's current position within a ±18s window
    let bestDistSq = Infinity;
    let bestGhostT = t;
    for (let i = 0; i < frames.length; i++) {
      const ft = frames[i][0];
      if (Math.abs(ft - t) > 18) continue;
      const dx = frames[i][1] - this.physics.position.x;
      const dy = frames[i][2] - this.physics.position.y;
      const dz = frames[i][3] - this.physics.position.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestGhostT = ft;
      }
    }
    if (bestDistSq < 180 * 180) {
      this.ghostDeltaSec = Number((t - bestGhostT).toFixed(1));
    }
  }

  private emitTelemetry(controls: FlightControlsInput, hullPct: number): void {
    const wp = this.missionMgr.getCurrentWaypoint();
    let wpDist = 0;
    let wpBearing = 0;
    let wpScreenX = 0.5;
    let wpScreenY = 0.5;
    let wpVisible = false;

    const headingDeg = (((-THREE.MathUtils.radToDeg(this.physics.yaw)) % 360) + 360) % 360;

    if (wp) {
      const dx = wp.position[0] - this.physics.position.x;
      const dy = wp.position[1] - this.physics.position.y;
      const dz = wp.position[2] - this.physics.position.z;
      wpDist = Math.round(Math.hypot(dx, dy, dz));

      // Bearing relative to aircraft heading
      const worldAngleDeg = (THREE.MathUtils.radToDeg(Math.atan2(dx, -dz)) + 360) % 360;
      let rel = worldAngleDeg - headingDeg;
      while (rel > 180) rel -= 360;
      while (rel < -180) rel += 360;
      wpBearing = rel;

      // Project 3D waypoint onto 2D viewport for clean AR HUD marker
      _projVec.set(wp.position[0], wp.position[1] + 2.5, wp.position[2]);
      _projVec.project(this.camera);
      wpVisible = _projVec.z < 1;
      wpScreenX = (_projVec.x + 1) * 0.5;
      wpScreenY = (1 - _projVec.y) * 0.5;
    }

    const activeMission = this.missionMgr.activeMission;
    const speedKmh = Math.round(this.physics.velocity.length() * 3.6);
    const courseBoard = activeMission
      ? this.saveSnapshot.challengeHighScores[activeMission.id]
      : undefined;
    const challengeBestScore =
      courseBoard && courseBoard.length > 0
        ? courseBoard[0].score
        : activeMission
          ? (this.saveSnapshot.missionRecords[activeMission.id]?.bestScore ?? 0)
          : 0;

    let dispatchDistM = 0;
    let dispatchScreenX = 0.5;
    let dispatchScreenY = 0.5;
    let dispatchVisible = false;
    let dispatchCanDropFlare = false;
    if (this.dispatchActive) {
      dispatchDistM = Math.round(this.physics.position.distanceTo(this.dispatchTargetPos));
      dispatchCanDropFlare = this.dispatchKind === 'sea_rescue' && dispatchDistM <= 85;
      _projVec.set(
        this.dispatchTargetPos.x,
        this.dispatchTargetPos.y + 8,
        this.dispatchTargetPos.z,
      );
      _projVec.project(this.camera);
      dispatchVisible = _projVec.z < 1;
      dispatchScreenX = (_projVec.x + 1) * 0.5;
      dispatchScreenY = (1 - _projVec.y) * 0.5;
    }

    this.callbacks.onTelemetry({
      speedKmh,
      altitudeM: Math.max(0, Math.round(this.physics.position.y)),
      verticalSpeedMs: Number(this.physics.velocity.y.toFixed(1)),
      headingDeg: Math.round(headingDeg),
      pitchDeg: Math.round(THREE.MathUtils.radToDeg(this.physics.pitch)),
      rollDeg: Math.round(THREE.MathUtils.radToDeg(this.physics.roll)),
      throttlePct: Math.round(Math.max(0, controls.throttle) * 100),
      boostEnergyPct: Math.round(this.physics.boostEnergy),
      hullPct,
      isLanded: this.physics.isLanded,
      isBoosting: this.physics.isBoosting,
      landingAssistActive: controls.landingAssist,
      isAerobatic: this.isCurrentAircraftAerobatic(),
      isInverted: this.physics.isInverted,
      activeManeuver: this.physics.activeManeuver,
      nearestPadName: this.physics.nearestPad?.name ?? null,
      nearestPadDistM: Math.round(this.physics.nearestPadDist),
      aircraftX: this.physics.position.x,
      aircraftZ: this.physics.position.z,
      missionActive: Boolean(activeMission && activeMission.type !== 'free_flight'),
      missionTitle: activeMission?.title ?? 'Free Flight',
      missionType: activeMission?.type ?? 'free_flight',
      objectiveText: this.missionMgr.getObjectiveText(),
      waypointIndex: this.missionMgr.waypointIndex,
      waypointTotal: activeMission?.waypoints.length ?? 0,
      waypointDistM: wpDist,
      waypointBearingDeg: wpBearing,
      waypointScreenX: wpScreenX,
      waypointScreenY: wpScreenY,
      waypointVisible: wpVisible,
      timeRemainingSec: this.missionMgr.timeRemainingSec,
      elapsedSec: this.missionMgr.elapsedSec + this.missionMgr.penaltySec,
      comfortPct: Math.round(this.missionMgr.comfortScore),
      cargoLoaded: this.missionMgr.cargoLoaded,
      challengeScore: this.missionMgr.challengeScore,
      challengeStreak: this.missionMgr.challengeStreak,
      challengePenaltySec: this.missionMgr.penaltySec,
      challengeBestScore,
      fps: Math.round(this.fpsSmooth),
      activeWeather: this.activeWeather,
      visibilityKm: this.cityWorld.getVisibilityKm(),
      flightEfficiencyPct: this.currentFlightEfficiencyPct,
      weatherDragPenaltyPct: Math.round((this.currentWeatherMods.dragMultiplier - 1) * 100),
      missionWaypoints: (activeMission?.waypoints ?? []).map((w) => ({
        id: w.id,
        x: w.position[0],
        z: w.position[2],
        kind: w.kind,
      })),
      stuntScore: this.stuntScore,
      stuntMultiplier: this.stuntMultiplier,
      stuntLabel: this.stuntLabel,
      stuntTimerPct: Math.round((this.stuntTimer / this.stuntMaxTimer) * 100),
      dispatchActive: this.dispatchActive,
      dispatchKind: this.dispatchKind,
      dispatchTitle: this.dispatchTitle,
      dispatchObjective: this.dispatchObjective,
      dispatchDistM,
      dispatchTimeLeft: Math.ceil(this.dispatchTimeLeft),
      dispatchCanDropFlare,
      dispatchScreenX,
      dispatchScreenY,
      dispatchVisible,
      ghostActive: Boolean(
        activeMission?.type === 'obstacle_challenge' && this.ghostPlaybackFrames,
      ),
      ghostDeltaSec: this.ghostDeltaSec,
      discoveredCount: this.discoveredSet.size,
      totalDiscoveries: DISCOVERY_CATALOG.length,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();

    this.flightAircraft?.dispose();
    this.garageAircraft?.dispose();
    this.ghostRig?.dispose();
    this.cityWorld.dispose();
    this.garageEnv.dispose();
    this.textures.dispose();
    this.physics.dispose();
    this.audio.dispose();
    this.haptics.cancel();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
