import * as THREE from 'three';
import type {FlightStepEvents} from '../physics/FlightPhysics';
import type {
  MissionDefinition,
  MissionResult,
  MissionWaypoint,
  PlayerSaveData,
} from '../types';

export interface MissionStepUpdate {
  waypointAdvanced: boolean;
  clearedKind?: MissionWaypoint['kind'];
  result?: MissionResult;
  ringsClearedDelta: number;
  perfectLandingDelta: number;
}

export class MissionManager {
  public activeMission: MissionDefinition | null = null;
  public waypointIndex = 0;
  public elapsedSec = 0;
  public timeRemainingSec = 0;
  public cargoLoaded = false;
  public comfortScore = 100;
  public precisionAccum = 0;
  public precisionCount = 0;
  public finished = false;

  // Obstacle Challenge live scoring state
  public challengeScore = 0;
  public challengeStreak = 0;
  public maxStreak = 0;
  public collisionsCount = 0;
  public penaltySec = 0;
  private lastGateTimeSec = 0;

  private padHoverTimer = 0;

  public start(mission: MissionDefinition): void {
    this.activeMission = mission;
    this.waypointIndex = 0;
    this.elapsedSec = 0;
    this.timeRemainingSec = mission.timeLimitSec;
    this.cargoLoaded = false;
    this.comfortScore = 100;
    this.precisionAccum = 0;
    this.precisionCount = 0;
    this.finished = false;
    this.padHoverTimer = 0;

    this.challengeScore = 0;
    this.challengeStreak = 0;
    this.maxStreak = 0;
    this.collisionsCount = 0;
    this.penaltySec = 0;
    this.lastGateTimeSec = 0;
  }

  public getCurrentWaypoint(): MissionWaypoint | null {
    if (!this.activeMission || this.activeMission.waypoints.length === 0) return null;
    return this.activeMission.waypoints[this.waypointIndex] ?? null;
  }

  public getObjectiveText(): string {
    if (!this.activeMission || this.activeMission.type === 'free_flight') {
      return '';
    }
    const wp = this.getCurrentWaypoint();
    if (!wp) return 'Mission Complete';
    if (wp.kind === 'pad_pickup') {
      return `${wp.label} (Land or hover low over pad)`;
    }
    if (wp.kind === 'pad_deliver' || wp.kind === 'pad_land') {
      return `${wp.label} (Touch down smoothly on pad)`;
    }
    return `${wp.label} (${this.waypointIndex + 1}/${this.activeMission.waypoints.length})`;
  }

  public step(
    dt: number,
    aircraftPos: THREE.Vector3,
    isLanded: boolean,
    hullPct: number,
    events: FlightStepEvents,
    save: PlayerSaveData,
  ): MissionStepUpdate {
    const out: MissionStepUpdate = {
      waypointAdvanced: false,
      ringsClearedDelta: 0,
      perfectLandingDelta: 0,
    };

    if (!this.activeMission || this.finished) return out;

    this.elapsedSec += dt;

    if (this.activeMission.type === 'free_flight') {
      return out;
    }

    // Track obstacle challenge collision penalties & streak resets
    if (events.collided) {
      this.collisionsCount += 1;
      if (this.activeMission.type === 'obstacle_challenge') {
        this.challengeStreak = 0;
        this.penaltySec += 2.0;
      }
    }

    // Countdown timer (includes obstacle challenge time penalties)
    if (this.activeMission.timeLimitSec > 0) {
      const effectiveElapsed = this.elapsedSec + this.penaltySec;
      this.timeRemainingSec = Math.max(0, this.activeMission.timeLimitSec - effectiveElapsed);
      if (this.timeRemainingSec <= 0) {
        this.finished = true;
        out.result = this.buildResult(false, 'Challenge timer expired before final gate.', save);
        return out;
      }
    }

    // Hull integrity failure
    if (hullPct <= 0) {
      this.finished = true;
      out.result = this.buildResult(false, 'Airframe hull integrity critical. Return for repairs.', save);
      return out;
    }

    // Passenger comfort tracking during Passenger Transport
    if (this.activeMission.type === 'passenger_transport' && this.cargoLoaded) {
      if (events.collided) {
        this.comfortScore = Math.max(0, this.comfortScore - (14 + events.collisionSeverity * 18));
      } else if (events.gForcePeak > 3.2) {
        this.comfortScore = Math.max(0, this.comfortScore - (events.gForcePeak - 3.2) * 3.8 * dt);
      }
    }

    const wp = this.getCurrentWaypoint();
    if (!wp) return out;

    const dx = aircraftPos.x - wp.position[0];
    const dy = aircraftPos.y - wp.position[1];
    const dz = aircraftPos.z - wp.position[2];
    const dist3d = Math.hypot(dx, dy, dz);
    const distHoriz = Math.hypot(dx, dz);

    let cleared = false;

    if (wp.kind === 'ring') {
      if (dist3d <= wp.radius) {
        cleared = true;
        out.ringsClearedDelta = 1;
        if (this.activeMission.type === 'obstacle_challenge') {
          this.challengeStreak += 1;
          this.maxStreak = Math.max(this.maxStreak, this.challengeStreak);
          const mult = Math.min(5, 1 + Math.floor((this.challengeStreak - 1) / 2));
          const splitSec = Math.max(1.5, this.elapsedSec - this.lastGateTimeSec);
          const speedBonus = Math.round(THREE.MathUtils.clamp((11 - splitSec) * 35, 0, 260));
          const centerBonus = Math.round(THREE.MathUtils.clamp((1 - dist3d / wp.radius) * 140, 20, 140));
          this.challengeScore += (220 + speedBonus + centerBonus) * mult;
          this.lastGateTimeSec = this.elapsedSec;
        }
      }
    } else if (wp.kind === 'pad_pickup') {
      // Allow either clean landing OR steady low hover within 5.5m above pad for 0.8s
      if (distHoriz <= wp.radius && dy >= -1.5 && dy <= 6.0) {
        if (isLanded) {
          cleared = true;
        } else {
          this.padHoverTimer += dt;
          if (this.padHoverTimer >= 0.75) {
            cleared = true;
          }
        }
      } else {
        this.padHoverTimer = 0;
      }
      if (cleared) {
        this.cargoLoaded = true;
      }
    } else if (wp.kind === 'pad_deliver' || wp.kind === 'pad_land') {
      if (isLanded && distHoriz <= wp.radius + 1.5 && Math.abs(dy) <= 3.5) {
        cleared = true;
        const centerAccuracy = THREE.MathUtils.clamp(1 - distHoriz / wp.radius, 0.25, 1);
        const touchScore = Math.round((centerAccuracy * 0.6 + (events.landingSoftness || 0.8) * 0.4) * 100);
        this.precisionAccum += touchScore;
        this.precisionCount += 1;
        if (touchScore >= 82) {
          out.perfectLandingDelta = 1;
        }
      }
    }

    if (cleared) {
      out.waypointAdvanced = true;
      out.clearedKind = wp.kind;
      this.padHoverTimer = 0;
      this.waypointIndex += 1;

      if (this.waypointIndex >= this.activeMission.waypoints.length) {
        this.finished = true;
        out.result = this.buildResult(true, undefined, save);
      }
    }

    return out;
  }

  private buildResult(success: boolean, failReason: string | undefined, save: PlayerSaveData): MissionResult {
    const m = this.activeMission!;
    const avgPrecision =
      this.precisionCount > 0 ? Math.round(this.precisionAccum / this.precisionCount) : 92;
    const comfort = Math.round(this.comfortScore);
    const effectiveTime = this.elapsedSec + this.penaltySec;

    if (!success) {
      return {
        missionId: m.id,
        missionTitle: m.title,
        missionType: m.type,
        success: false,
        failReason,
        elapsedSec: effectiveTime,
        timeRemainingSec: this.timeRemainingSec,
        score: m.type === 'obstacle_challenge' ? this.challengeScore : 0,
        grade: 'F',
        creditsEarned: Math.round(m.creditReward * 0.14),
        xpEarned: Math.round(m.xpReward * 0.22),
        firstClearBonus: 0,
        precisionScore: avgPrecision,
        comfortScore: comfort,
        leveledUp: false,
        newLevel: save.level,
        collisionsCount: this.collisionsCount,
        maxStreak: this.maxStreak,
        penaltySec: this.penaltySec,
      };
    }

    let rawScore: number;
    let grade: MissionResult['grade'];

    if (m.type === 'obstacle_challenge') {
      const timeBonus = Math.round(this.timeRemainingSec * 22);
      const flawlessBonus = this.collisionsCount === 0 ? 750 : 0;
      const parBonus = effectiveTime <= m.parTimeSec ? 600 : 0;
      rawScore = Math.max(500, this.challengeScore + timeBonus + flawlessBonus + parBonus);
      const gateCount = Math.max(1, m.waypoints.length);
      const sThreshold = gateCount * 920;
      const aThreshold = gateCount * 680;
      const bThreshold = gateCount * 460;
      grade =
        rawScore >= sThreshold
          ? 'S'
          : rawScore >= aThreshold
            ? 'A'
            : rawScore >= bThreshold
              ? 'B'
              : 'C';
    } else {
      const timeBonusRatio =
        m.parTimeSec > 0
          ? THREE.MathUtils.clamp(m.parTimeSec / Math.max(12, effectiveTime), 0.55, 1.35)
          : 1;

      const qualityFactor =
        m.type === 'passenger_transport'
          ? comfort / 100
          : m.type === 'precision_landing'
            ? avgPrecision / 100
            : 0.92;

      rawScore = Math.round(1000 * timeBonusRatio * (0.65 + qualityFactor * 0.45));
      grade = rawScore >= 1120 ? 'S' : rawScore >= 920 ? 'A' : rawScore >= 740 ? 'B' : 'C';
    }

    const gradeMult = grade === 'S' ? 1.35 : grade === 'A' ? 1.15 : grade === 'B' ? 1.0 : 0.85;
    const alreadyCleared = Boolean(save.missionRecords[m.id]?.completed);
    const firstClearBonus = alreadyCleared ? 0 : Math.round(m.creditReward * 0.4);
    const creditsEarned = Math.round(m.creditReward * gradeMult) + firstClearBonus;
    const xpEarned = Math.round(m.xpReward * gradeMult);

    return {
      missionId: m.id,
      missionTitle: m.title,
      missionType: m.type,
      success: true,
      elapsedSec: effectiveTime,
      timeRemainingSec: this.timeRemainingSec,
      score: rawScore,
      grade,
      creditsEarned,
      xpEarned,
      firstClearBonus,
      precisionScore: avgPrecision,
      comfortScore: comfort,
      leveledUp: false,
      newLevel: save.level,
      collisionsCount: this.collisionsCount,
      maxStreak: this.maxStreak,
      penaltySec: this.penaltySec,
    };
  }
}
