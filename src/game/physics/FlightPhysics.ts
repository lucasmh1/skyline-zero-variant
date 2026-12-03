import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import {LANDING_PADS} from '../data/catalog';
import type {
  AerobaticManeuverType,
  ControlsMode,
  EffectiveFlightStats,
  FlightControlsInput,
  LandingPad,
} from '../types';
import type {StaticBoxCollider} from '../world/CoastalCityWorld';

export interface WeatherFlightModifiers {
  dragMultiplier: number; // 1.0 clear, >1.0 rain/fog air resistance
  energyDrainMultiplier: number; // increases boost drain & reduces regen
  liftFactor: number; // slight vertical thrust penalty in dense fog/rain
  turbulence: number; // 0..1 gentle wind gust sway
}

export const CLEAR_WEATHER_MODIFIERS: WeatherFlightModifiers = {
  dragMultiplier: 1.0,
  energyDrainMultiplier: 1.0,
  liftFactor: 1.0,
  turbulence: 0.0,
};

export interface FlightStepEvents {
  collided: boolean;
  collisionSeverity: number; // 0..1
  justTookOff: boolean;
  justLanded: boolean;
  landingSoftness: number; // 0..1
  landedPad: LandingPad | null;
  distanceDeltaKm: number;
  gForcePeak: number;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _qDelta = new THREE.Quaternion();
const _qLevel = new THREE.Quaternion();
const _localX = new THREE.Vector3(1, 0, 0);
const _localY = new THREE.Vector3(0, 1, 0);
const _localZ = new THREE.Vector3(0, 0, 1);

/**
 * Rapier 3D physics + futuristic electric VTOL flight dynamics controller.
 * Civilian VTOLs use smooth executive pitch/roll-clamped stabilization.
 * The classified military stealth craft (SPECTRE-X9 Phantom) unlocks full 6-DOF
 * quaternion aerobatic control: uncapped 360° loop-de-loops, barrel rolls, and inverted flight.
 */
export class FlightPhysics {
  private rapierReady = false;
  private world: RAPIER.World | null = null;
  private aircraftBody: RAPIER.RigidBody | null = null;
  private aircraftCollider: RAPIER.Collider | null = null;
  private staticColliders: StaticBoxCollider[] = [];

  // Kinematic / flight state
  public position = new THREE.Vector3(120, 12.4, 10);
  public velocity = new THREE.Vector3();
  public quaternion = new THREE.Quaternion();
  public yaw = 0; // radians (0 faces -Z)
  public pitch = 0;
  public roll = 0;

  // Exclusive military aerobatics state
  public activeManeuver: AerobaticManeuverType | null = null;
  private maneuverProgressRad = 0;
  private pitchVel = 0;
  private rollVel = 0;
  private yawVel = 0;
  public isInverted = false;

  public boostEnergy = 100;
  public hull = 100;
  public maxHull = 100;
  public isLanded = true;
  public isBoosting = false;
  public nearestPad: LandingPad | null = LANDING_PADS[0];
  public nearestPadDist = 0;
  public lastTouchdownSpeed = 0;

  private wasLanded = true;
  private collisionCooldown = 0;
  private prevVel = new THREE.Vector3();

  public async init(colliders: StaticBoxCollider[]): Promise<void> {
    this.staticColliders = colliders;
    try {
      await RAPIER.init();
      const world = new RAPIER.World({x: 0, y: 0, z: 0});
      this.world = world;

      // Register all buildings, terrain, pads, and structures in Rapier
      for (const c of colliders) {
        const desc = RAPIER.ColliderDesc.cuboid(c.hx, c.hy, c.hz).setTranslation(c.cx, c.cy, c.cz);
        world.createCollider(desc);
      }

      // Dynamic body for aircraft collision checks
      const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        this.position.x,
        this.position.y + 1.1,
        this.position.z,
      );
      this.aircraftBody = world.createRigidBody(rbDesc);
      const colDesc = RAPIER.ColliderDesc.ball(2.8);
      this.aircraftCollider = world.createCollider(colDesc, this.aircraftBody);
      this.rapierReady = true;
    } catch {
      // Fallback AABB collision uses staticColliders directly if WASM fails
      this.rapierReady = false;
    }
  }

  public resetToPad(pad: LandingPad, stats: EffectiveFlightStats): void {
    this.position.set(pad.position[0], pad.position[1] + 0.16, pad.position[2]);
    this.velocity.set(0, 0, 0);
    this.prevVel.set(0, 0, 0);
    this.yaw = THREE.MathUtils.degToRad(pad.heading);
    this.pitch = 0;
    this.roll = 0;
    this.pitchVel = 0;
    this.rollVel = 0;
    this.yawVel = 0;
    this.activeManeuver = null;
    this.maneuverProgressRad = 0;
    this.isInverted = false;
    this.syncQuaternion();
    this.boostEnergy = 100;
    this.maxHull = stats.maxArmor;
    this.hull = stats.maxArmor;
    this.isLanded = true;
    this.wasLanded = true;
    this.isBoosting = false;
    this.nearestPad = pad;
    this.nearestPadDist = 0;
    this.collisionCooldown = 0;
  }

  /**
   * Triggers a crisp 360-degree aerobatic maneuver (Military Stealth Craft ONLY).
   */
  public triggerManeuver(type: AerobaticManeuverType): boolean {
    if (this.isLanded || this.position.y < 14) return false;
    this.activeManeuver = type;
    this.maneuverProgressRad = 0;
    return true;
  }

  public cancelManeuver(): void {
    this.activeManeuver = null;
    this.maneuverProgressRad = 0;
  }

  private syncQuaternion(): void {
    _euler.set(this.pitch, this.yaw, this.roll, 'YXZ');
    this.quaternion.setFromEuler(_euler);
  }

  private extractEulerFromQuaternion(): void {
    _forward.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
    _up.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();
    this.isInverted = _up.y < -0.15;
    // Safe yaw/pitch/roll extraction for telemetry & hover transition
    this.yaw = Math.atan2(-_forward.x, -_forward.z);
    this.pitch = Math.asin(THREE.MathUtils.clamp(_forward.y, -1, 1));
    _right.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();
    this.roll = Math.atan2(_right.y, _up.y);
  }

  public step(
    dt: number,
    input: FlightControlsInput,
    stats: EffectiveFlightStats,
    controlsMode: ControlsMode,
    invertPitch: boolean,
    weather: WeatherFlightModifiers = CLEAR_WEATHER_MODIFIERS,
    elapsed = 0,
    aerobaticEnabled = false,
  ): FlightStepEvents {
    const clampedDt = Math.min(dt, 0.05);
    if (this.collisionCooldown > 0) this.collisionCooldown -= clampedDt;
    this.prevVel.copy(this.velocity);

    // Ensure non-military craft never retain aerobatic state
    if (!aerobaticEnabled && this.activeManeuver) {
      this.cancelManeuver();
    }

    // Find nearest landing pad
    let bestPad: LandingPad = LANDING_PADS[0];
    let bestDist = Infinity;
    for (const pad of LANDING_PADS) {
      const dx = this.position.x - pad.position[0];
      const dz = this.position.z - pad.position[2];
      const d = Math.hypot(dx, dz);
      if (d < bestDist) {
        bestDist = d;
        bestPad = pad;
      }
    }
    this.nearestPad = bestPad;
    this.nearestPadDist = bestDist;

    // Takeoff detection when sitting on pad
    if (this.isLanded && (input.verticalThrust > 0.12 || input.throttle > 0.25 || input.boost)) {
      this.isLanded = false;
    }

    // Boost logic (weather increases energy load & lowers passive recovery)
    const wantsBoost = input.boost && this.boostEnergy > 4 && !input.brake && !this.isLanded;
    this.isBoosting = wantsBoost;
    if (wantsBoost) {
      this.boostEnergy = Math.max(
        0,
        this.boostEnergy - stats.boostDrainRate * weather.energyDrainMultiplier * clampedDt,
      );
    } else {
      this.boostEnergy = Math.min(
        100,
        this.boostEnergy + (stats.energyRegenRate / weather.energyDrainMultiplier) * clampedDt,
      );
    }

    const stickX = THREE.MathUtils.clamp(input.stickX, -1, 1);
    const stickYRaw = THREE.MathUtils.clamp(input.stickY, -1, 1);
    const stickY = invertPitch ? -stickYRaw : stickYRaw;
    const rudderInput = THREE.MathUtils.clamp(input.yawInput ?? 0, -1, 1);

    const speedEfficiencyScale = 1 / (1 + (weather.dragMultiplier - 1) * 0.38);
    const effectiveMaxSpeed =
      stats.maxSpeed * speedEfficiencyScale * (this.isBoosting ? stats.boostMultiplier : 1.0);
    const throttleTarget = input.brake ? 0 : Math.max(-0.28, input.throttle);

    // ------------------------------------------------------------------
    // EXCLUSIVE FULL-CONTROL 6-DOF AEROBATICS (Military Stealth Craft ONLY)
    // ------------------------------------------------------------------
    const useAerobatics = aerobaticEnabled && !this.isLanded && !input.landingAssist;

    if (useAerobatics) {
      // Manual stick override cancels an auto-maneuver immediately
      if (this.activeManeuver && (Math.abs(stickX) > 0.42 || Math.abs(stickY) > 0.42 || input.brake)) {
        this.cancelManeuver();
      }

      const speed3D = this.velocity.length();
      let targetPitchRate = 0;
      let targetRollRate = 0;
      let targetYawRate = -rudderInput * stats.yawRate * 1.25;

      if (this.activeManeuver === 'loop') {
        // Crisp 360° vertical pitch loop-de-loop
        const loopSpeedRad = 2.35;
        const stepRad = loopSpeedRad * clampedDt;
        targetPitchRate = loopSpeedRad;
        this.maneuverProgressRad += stepRad;
        if (this.maneuverProgressRad >= Math.PI * 2) {
          this.cancelManeuver();
        }
      } else if (this.activeManeuver === 'roll_left' || this.activeManeuver === 'roll_right') {
        // Snappy 360° fighter-jet barrel roll with subtle helical nose lift
        const dir = this.activeManeuver === 'roll_left' ? 1 : -1;
        const rollSpeedRad = 4.35;
        const stepRad = rollSpeedRad * clampedDt;
        targetRollRate = dir * rollSpeedRad;
        // Gentle helical nose pull during first half of barrel roll for true barrel arc
        targetPitchRate = Math.sin(this.maneuverProgressRad * 0.5) * 0.42;
        this.maneuverProgressRad += stepRad;
        if (this.maneuverProgressRad >= Math.PI * 2) {
          this.cancelManeuver();
        }
      } else {
        // Full 6-DOF Fighter / Gunship Flight with Coordinated Rudder Feel:
        //  - Progressive stick curve so moderate inputs carve silky bank+rudder turns
        //  - Active rudder yaw engages smoothly at ALL stick deflections (never drops out!)
        //  - Banking into a turn naturally feeds aerodynamic lift-vector turn rate
        //  - Holding full stick or pressing Loop/Roll still unleashes full 360° aerobatics
        const pitchRateScale = controlsMode === 'beginner' ? 2.1 : 2.6;
        const rollRateScale = controlsMode === 'beginner' ? 2.15 : 2.95;

        const curvedStickX = Math.sign(stickX) * Math.pow(Math.abs(stickX), 1.28);
        targetPitchRate = -stickY * pitchRateScale;
        targetRollRate = -curvedStickX * rollRateScale;

        _up.set(0, 1, 0).applyQuaternion(this.quaternion);
        const uprightFactor = THREE.MathUtils.clamp((_up.y + 0.15) / 1.15, 0, 1);

        // 1. Direct coordinated rudder authority whenever steering left/right
        const rudderAuthority = controlsMode === 'beginner' ? 1.05 : 0.88;
        targetYawRate -= stickX * stats.yawRate * rudderAuthority * (0.35 + 0.65 * uprightFactor);

        // 2. Aerodynamic bank-to-turn carve (tilting wings smoothly pulls nose around the horizon)
        const airspeedTurnWeight = THREE.MathUtils.clamp(speed3D / 36, 0.25, 1.15);
        const bankSign = Math.sin(this.roll);
        targetYawRate += bankSign * stats.yawRate * 0.62 * airspeedTurnWeight * uprightFactor;
      }

      // Smooth responsive angular rate damping (fighter-jet crispness with authentic rudder weight)
      const rateResp = this.activeManeuver ? 14 : 9.2;
      this.pitchVel = THREE.MathUtils.damp(this.pitchVel, targetPitchRate, rateResp, clampedDt);
      this.rollVel = THREE.MathUtils.damp(this.rollVel, targetRollRate, rateResp, clampedDt);
      this.yawVel = THREE.MathUtils.damp(this.yawVel, targetYawRate, 7.6, clampedDt);

      // Integrate attitude strictly in local aircraft axes (ZERO gimbal lock!)
      if (Math.abs(this.pitchVel) > 0.0001) {
        _qDelta.setFromAxisAngle(_localX, this.pitchVel * clampedDt);
        this.quaternion.multiply(_qDelta);
      }
      if (Math.abs(this.rollVel) > 0.0001) {
        _qDelta.setFromAxisAngle(_localZ, this.rollVel * clampedDt);
        this.quaternion.multiply(_qDelta);
      }
      if (Math.abs(this.yawVel) > 0.0001) {
        // Blend world-vertical yaw when upright for crisp rudder carving + pure local yaw when inverted/looping
        _up.set(0, 1, 0).applyQuaternion(this.quaternion);
        if (_up.y > 0.45 && !this.activeManeuver) {
          _qDelta.setFromAxisAngle(_localY, this.yawVel * clampedDt);
          this.quaternion.premultiply(_qDelta);
        } else {
          _qDelta.setFromAxisAngle(_localY, this.yawVel * clampedDt);
          this.quaternion.multiply(_qDelta);
        }
      }
      this.quaternion.normalize();

      // Gentle upright roll-centering when pilot releases stick after a normal banked turn
      // (Preserves full inverted flight whenever rolled past ~68° or during maneuvers!)
      if (!this.activeManeuver && Math.abs(stickX) < 0.06 && Math.abs(rudderInput) < 0.06) {
        _up.set(0, 1, 0).applyQuaternion(this.quaternion);
        if (_up.y > 0.48) {
          const levelRate = speed3D < 14 && Math.abs(stickY) < 0.06 ? 3.4 : 2.1;
          _forward.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
          const flatYaw = Math.atan2(-_forward.x, -_forward.z);
          const keepPitch =
            speed3D < 14 && Math.abs(stickY) < 0.06
              ? 0
              : Math.asin(THREE.MathUtils.clamp(_forward.y, -0.92, 0.92));
          _euler.set(keepPitch, flatYaw, 0, 'YXZ');
          _qLevel.setFromEuler(_euler);
          this.quaternion.slerp(_qLevel, 1 - Math.exp(-levelRate * clampedDt));
        }
      }

      // Gentle ground-clearance nose-up protection when diving steeply very close to ocean/ground
      if (this.position.y < 14 && !this.activeManeuver) {
        _forward.set(0, 0, -1).applyQuaternion(this.quaternion);
        if (_forward.y < -0.25) {
          _qDelta.setFromAxisAngle(_localX, 1.9 * clampedDt);
          this.quaternion.multiply(_qDelta).normalize();
        }
      }

      this.extractEulerFromQuaternion();

      // True 3D aerodynamic velocity along aircraft's 3D nose vector (supports loops, dives, inverted flight!)
      _forward.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
      _up.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

      // Ensure crisp airspeed during triggered loop / barrel roll maneuvers
      const maneuverMinSpeed = this.activeManeuver === 'loop' ? 56 : this.activeManeuver ? 48 : 0;
      const targetForwardSpeed = Math.max(
        maneuverMinSpeed,
        this.isBoosting
          ? effectiveMaxSpeed
          : throttleTarget * stats.maxSpeed * speedEfficiencyScale,
      );

      // Combine true 3D forward jet thrust with VTOL vertical lift
      const vtolVert = input.verticalThrust * stats.maxVerticalSpeed * weather.liftFactor;
      const desiredVx = _forward.x * targetForwardSpeed;
      const desiredVy = _forward.y * targetForwardSpeed + vtolVert;
      const desiredVz = _forward.z * targetForwardSpeed;

      const accelResp = input.brake ? 4.8 : this.activeManeuver ? 4.2 : 2.4 + stats.acceleration * 0.036;
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, desiredVx, accelResp, clampedDt);
      this.velocity.y = THREE.MathUtils.damp(this.velocity.y, desiredVy, accelResp, clampedDt);
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, desiredVz, accelResp, clampedDt);

      // Subtle aerodynamic energy exchange during vertical loops (feels crisp and physical)
      if (!this.isBoosting && Math.abs(_forward.y) > 0.35 && speed3D > 20) {
        this.velocity.y -= 3.2 * clampedDt;
      }

      // Subtle weather turbulence
      if (weather.turbulence > 0.01) {
        const gustX = Math.sin(elapsed * 2.1 + this.position.z * 0.02) * weather.turbulence * 2.1;
        const gustY = Math.cos(elapsed * 1.7 + this.position.x * 0.02) * weather.turbulence * 1.1;
        this.velocity.x += gustX * clampedDt;
        this.velocity.y += gustY * clampedDt;
      }

      // Coasting drag
      if (Math.abs(input.throttle) < 0.05 && !this.isBoosting && !this.activeManeuver) {
        const drag = Math.exp(-stats.dragFactor * weather.dragMultiplier * clampedDt);
        this.velocity.x *= drag;
        this.velocity.z *= drag;
      }
    } else {
      // ------------------------------------------------------------------
      // STANDARD CIVILIAN VTOL FLIGHT (or Landed / Landing Assist)
      // ------------------------------------------------------------------
      this.cancelManeuver();
      this.pitchVel = 0;
      this.rollVel = 0;
      this.yawVel = 0;
      this.isInverted = false;

      const maxRoll = controlsMode === 'beginner' ? 0.56 : 0.92;
      const maxPitch = controlsMode === 'beginner' ? 0.42 : 0.72;

      if (!this.isLanded) {
        this.yaw -= (stickX + rudderInput * 0.65) * stats.yawRate * clampedDt;
        const targetRoll = -stickX * maxRoll;
        const targetPitch = -stickY * maxPitch;
        const stab = controlsMode === 'beginner' ? 5.6 : 3.8;
        this.roll = THREE.MathUtils.damp(this.roll, targetRoll, stab, clampedDt);
        this.pitch = THREE.MathUtils.damp(this.pitch, targetPitch, stab, clampedDt);
      } else {
        this.roll = THREE.MathUtils.damp(this.roll, 0, 8, clampedDt);
        this.pitch = THREE.MathUtils.damp(this.pitch, 0, 8, clampedDt);
      }

      this.syncQuaternion();

      // Forward & horizontal direction vectors
      _forward.set(0, 0, -1).applyQuaternion(this.quaternion).normalize();
      _right.set(1, 0, 0).applyQuaternion(this.quaternion).normalize();

      // Forward & lateral propulsion (affected by weather aerodynamic drag)
      const targetForwardSpeed = this.isBoosting
        ? effectiveMaxSpeed
        : throttleTarget * stats.maxSpeed * speedEfficiencyScale;

      const desiredVx = _forward.x * targetForwardSpeed;
      const desiredVz = _forward.z * targetForwardSpeed;

      // Vertical VTOL thrust (plus pitch-induced climb/dive when cruising fast)
      const forwardSpeedMag = Math.hypot(this.velocity.x, this.velocity.z);
      const aeroClimb =
        forwardSpeedMag > 14 ? Math.sin(this.pitch) * forwardSpeedMag * 0.72 : 0;
      let desiredVy = input.verticalThrust * stats.maxVerticalSpeed * weather.liftFactor + aeroClimb;

      // Subtle rain crosswind / fog thermal turbulence while airborne
      if (!this.isLanded && weather.turbulence > 0.01 && !input.landingAssist) {
        const gustX = Math.sin(elapsed * 2.1 + this.position.z * 0.02) * weather.turbulence * 2.4;
        const gustY = Math.cos(elapsed * 1.7 + this.position.x * 0.02) * weather.turbulence * 1.3;
        this.velocity.x += gustX * clampedDt;
        this.velocity.y += gustY * clampedDt;
      }

      // Landing Assist: automatically centers over nearby pad and gently descends!
      if (input.landingAssist && !this.isLanded && bestDist < 72) {
        const padPos = bestPad.position;
        const toPadX = padPos[0] - this.position.x;
        const toPadZ = padPos[2] - this.position.z;
        const horizPull = Math.min(1, bestDist / 26);

        // Gentle alignment toward pad center
        this.velocity.x = THREE.MathUtils.damp(
          this.velocity.x,
          THREE.MathUtils.clamp(toPadX * 0.9, -22, 22) * horizPull,
          3.6,
          clampedDt,
        );
        this.velocity.z = THREE.MathUtils.damp(
          this.velocity.z,
          THREE.MathUtils.clamp(toPadZ * 0.9, -22, 22) * horizPull,
          3.6,
          clampedDt,
        );

        const altAbovePad = this.position.y - (padPos[1] + 0.16);
        if (bestDist < bestPad.radius * 0.95) {
          desiredVy = altAbovePad > 2.5 ? -Math.min(8.5, altAbovePad * 0.8) : -2.6;
        } else if (altAbovePad < 14) {
          desiredVy = 6.5; // clear rooftop parapet before descending
        }
        this.pitch = THREE.MathUtils.damp(this.pitch, 0, 6, clampedDt);
        this.roll = THREE.MathUtils.damp(this.roll, 0, 6, clampedDt);
        this.syncQuaternion();
      } else if (!this.isLanded) {
        const accelResp = input.brake ? 4.4 : 1.7 + stats.acceleration * 0.032;
        this.velocity.x = THREE.MathUtils.damp(this.velocity.x, desiredVx, accelResp, clampedDt);
        this.velocity.z = THREE.MathUtils.damp(this.velocity.z, desiredVz, accelResp, clampedDt);
      }

      // Vertical damping & hover hold
      const vertResp = input.brake ? 4.8 : 2.2 + stats.verticalAccel * 0.04;
      if (!this.isLanded) {
        this.velocity.y = THREE.MathUtils.damp(this.velocity.y, desiredVy, vertResp, clampedDt);
        // Aerodynamic efficiency drag when coasting (amplified by weather drag multiplier)
        if (Math.abs(input.throttle) < 0.05 && !this.isBoosting && !input.landingAssist) {
          const drag = Math.exp(-stats.dragFactor * weather.dragMultiplier * clampedDt);
          this.velocity.x *= drag;
          this.velocity.z *= drag;
        }
      } else {
        this.velocity.set(0, 0, 0);
      }
    }

    // Clamp expanded 4.8km x 4.8km frontier airspace bounds softly
    const nextX = THREE.MathUtils.clamp(this.position.x + this.velocity.x * clampedDt, -2380, 2380);
    const nextY = THREE.MathUtils.clamp(this.position.y + this.velocity.y * clampedDt, 2.2, 680);
    const nextZ = THREE.MathUtils.clamp(this.position.z + this.velocity.z * clampedDt, -2380, 2380);

    const prevX = this.position.x;
    const prevY = this.position.y;
    const prevZ = this.position.z;

    this.position.set(nextX, nextY, nextZ);

    // Update Rapier kinematic rigid body & step physics world
    if (this.rapierReady && this.world && this.aircraftBody) {
      this.aircraftBody.setNextKinematicTranslation({
        x: this.position.x,
        y: this.position.y + 1.1,
        z: this.position.z,
      });
      this.world.step();
    }

    // Collision & Landing Resolution against city buildings, terrain, and rooftop pads
    let collided = false;
    let collisionSeverity = 0;
    let landedPad: LandingPad | null = null;
    const craftRadiusX = 3.2;
    const craftRadiusZ = 3.2;

    // 1. Check landing pad surfaces first for clean precision touchdowns
    for (const pad of LANDING_PADS) {
      const dist = Math.hypot(
        this.position.x - pad.position[0],
        this.position.z - pad.position[2],
      );
      const padTop = pad.position[1] + 0.16;
      if (dist <= pad.radius + 1.2 && prevY >= padTop - 1.2 && this.position.y <= padTop + 0.35) {
        const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        const sinkSpeed = Math.abs(this.velocity.y);
        this.position.y = padTop;

        if (horizSpeed < 16 && sinkSpeed < 12 && input.verticalThrust <= 0.1) {
          this.lastTouchdownSpeed = sinkSpeed;
          this.isLanded = true;
          this.velocity.set(0, 0, 0);
          landedPad = pad;
        } else {
          // Skimmed pad fast — bounce lightly
          this.velocity.y = Math.max(2.5, Math.abs(this.velocity.y) * 0.35);
          if (sinkSpeed > 12) {
            collided = true;
            collisionSeverity = Math.min(1, sinkSpeed / 28);
          }
        }
      }
    }

    // 2. Building & terrain solid AABB + Rapier contact verification
    if (!this.isLanded) {
      for (const box of this.staticColliders) {
        const dx = this.position.x - box.cx;
        const dz = this.position.z - box.cz;
        const dy = this.position.y + 1.1 - box.cy;

        const overlapX = box.hx + craftRadiusX - Math.abs(dx);
        const overlapZ = box.hz + craftRadiusZ - Math.abs(dz);
        const overlapY = box.hy + 1.1 - Math.abs(dy);

        if (overlapX > 0 && overlapZ > 0 && overlapY > 0) {
          // Determine minimum penetration axis
          if (overlapY <= overlapX && overlapY <= overlapZ && dy > 0) {
            // Top of building or ground
            this.position.y = box.cy + box.hy + 0.12;
            const impact = Math.abs(this.velocity.y);
            if (impact > 9.5 && this.collisionCooldown <= 0) {
              collided = true;
              collisionSeverity = Math.min(1, impact / 26);
            }
            if (box.isPad && Math.hypot(this.velocity.x, this.velocity.z) < 12) {
              this.isLanded = true;
              this.velocity.set(0, 0, 0);
            } else {
              this.velocity.y = Math.max(3.5, Math.abs(this.velocity.y) * 0.35);
            }
          } else {
            // Side wall graze / building collision
            const speed = this.velocity.length();
            if (overlapX < overlapZ) {
              this.position.x += dx >= 0 ? overlapX + 0.4 : -(overlapX + 0.4);
              this.velocity.x = (dx >= 0 ? 1 : -1) * Math.max(8, Math.abs(this.velocity.x) * 0.45);
            } else {
              this.position.z += dz >= 0 ? overlapZ + 0.4 : -(overlapZ + 0.4);
              this.velocity.z = (dz >= 0 ? 1 : -1) * Math.max(8, Math.abs(this.velocity.z) * 0.45);
            }
            if (this.collisionCooldown <= 0) {
              collided = true;
              collisionSeverity = Math.min(1, Math.max(0.25, speed / 48));
            }
          }
        }
      }

      // Ocean surface water skim guard (auto-lift above waves)
      if (this.position.y <= 2.35 && this.position.x > 165) {
        this.position.y = 2.4;
        this.velocity.y = Math.max(4.5, Math.abs(this.velocity.y) * 0.4);
        if (this.collisionCooldown <= 0) {
          collided = true;
          collisionSeverity = 0.28;
        }
      }
    }

    if (collided) {
      this.collisionCooldown = 0.55;
      const dmg = Math.round(6 + collisionSeverity * 24);
      this.hull = Math.max(0, this.hull - dmg);
    }

    const justTookOff = !this.isLanded && this.wasLanded;
    const justLanded = this.isLanded && !this.wasLanded;
    this.wasLanded = this.isLanded;

    const landingSoftness = justLanded
      ? THREE.MathUtils.clamp(1 - this.lastTouchdownSpeed / 10, 0.2, 1)
      : 0;

    const distDelta = Math.hypot(
      this.position.x - prevX,
      this.position.y - prevY,
      this.position.z - prevZ,
    );

    const accelMag = this.velocity.distanceTo(this.prevVel) / Math.max(0.016, clampedDt);
    const gForcePeak = 1 + accelMag / 9.81;

    return {
      collided,
      collisionSeverity,
      justTookOff,
      justLanded,
      landingSoftness,
      landedPad,
      distanceDeltaKm: distDelta / 1000,
      gForcePeak,
    };
  }

  public dispose(): void {
    try {
      this.world?.free();
    } catch {
      // ignore wasm cleanup errors
    }
    this.world = null;
    this.aircraftBody = null;
    this.aircraftCollider = null;
  }
}
