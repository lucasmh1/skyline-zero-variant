/**
 * Tactile Haptics Engine for SKYLINE ZERO.
 * Drives Samsung / Android linear vibration motors via native VibrationEffect waveforms
 * and amplitude control (`window.SkylineAndroid`), with clean Web Vibration API fallback.
 */
export class HapticsEngine {
  private enabled = true;
  private wasBoosting = false;
  private boostPulseTimer = 0;
  private thrustPulseTimer = 0;
  private eventCooldown = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.cancel();
    }
  }

  public reset(): void {
    this.wasBoosting = false;
    this.boostPulseTimer = 0;
    this.thrustPulseTimer = 0;
    this.eventCooldown = 0;
    this.cancel();
  }

  private playOneShot(durationMs: number, amplitude: number): void {
    if (!this.enabled) return;
    const ms = Math.round(Math.max(10, Math.min(250, durationMs)));
    const amp = Math.round(Math.max(1, Math.min(255, amplitude)));
    try {
      const bridge = window.SkylineAndroid;
      if (bridge?.vibrateAmplitude) {
        bridge.vibrateAmplitude(ms, amp);
        return;
      }
      if (bridge?.vibrate) {
        bridge.vibrate(ms);
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore on unsupported devices
    }
  }

  private playWaveform(timings: number[], amplitudes: number[]): void {
    if (!this.enabled || timings.length === 0 || timings.length !== amplitudes.length) return;
    try {
      const bridge = window.SkylineAndroid;
      if (bridge?.vibrateWaveform) {
        bridge.vibrateWaveform(timings.join(','), amplitudes.join(','));
        return;
      }
      if (bridge?.vibrate) {
        const totalOn = timings.reduce((acc, t, idx) => acc + (amplitudes[idx] > 0 ? t : 0), 0);
        bridge.vibrate(Math.min(180, Math.max(20, totalOn)));
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        // Convert amplitude waveform into alternating [on, off, on, ...] web vibration pattern
        const webPattern: number[] = [];
        for (let i = 0; i < timings.length; i++) {
          if (amplitudes[i] > 0) {
            webPattern.push(timings[i]);
            if (i < timings.length - 1 && amplitudes[i + 1] > 0) {
              webPattern.push(12);
            }
          } else {
            if (webPattern.length === 0) webPattern.push(0);
            webPattern.push(timings[i]);
          }
        }
        navigator.vibrate(webPattern);
      }
    } catch {
      // Ignore
    }
  }

  /** Rising 4-stage VTOL rotor spool-up when lifting off a pad */
  public playLiftoff(): void {
    this.eventCooldown = 0.28;
    this.playWaveform([42, 55, 72, 85], [75, 135, 205, 130]);
  }

  /** Cushioned or firm suspension-compression double-thud on touchdown */
  public playLanding(softness: number): void {
    this.eventCooldown = 0.22;
    if (softness >= 0.6) {
      // Smooth executive touchdown settle
      this.playWaveform([30, 24, 38], [135, 0, 62]);
    } else {
      // Firm landing gear compression
      this.playWaveform([46, 22, 54], [225, 0, 118]);
    }
  }

  /** Punchy afterburner ignition kick */
  public playBoostIgnite(): void {
    this.eventCooldown = 0.16;
    this.playWaveform([26, 16, 56], [175, 85, 245]);
  }

  /** Crisp double-tap waypoint ring pass */
  public playCheckpoint(): void {
    this.eventCooldown = 0.12;
    this.playWaveform([18, 24, 24], [115, 0, 175]);
  }

  /** Heavy hull impact scaled by severity */
  public playCollision(severity: number): void {
    this.eventCooldown = 0.25;
    const s = Math.max(0.2, Math.min(1, severity));
    const peak = Math.round(145 + s * 110);
    const tail = Math.round(70 + s * 75);
    this.playWaveform([55, 25, 65], [peak, 0, tail]);
  }

  /** Intense red-alert pulsing alarm vibration for ACCESS DENIED */
  public playAccessDenied(): void {
    this.eventCooldown = 1.6;
    this.playWaveform(
      [110, 70, 110, 70, 140, 70, 180, 70, 180],
      [255, 0, 255, 0, 255, 0, 255, 0, 255],
    );
  }

  /** Ascending power-up haptic surge when GODMODE override is accepted */
  public playGodModeUnlocked(): void {
    this.eventCooldown = 0.85;
    this.playWaveform(
      [45, 28, 65, 28, 95, 28, 130],
      [145, 0, 195, 0, 235, 0, 255],
    );
  }

  /** Rolling atmospheric thunderclap vibration scaled by strike proximity */
  public playThunderRumble(intensity: number): void {
    if (!this.enabled || this.eventCooldown > 0.05) return;
    const s = Math.max(0.25, Math.min(1, intensity));
    const peak = Math.round(90 + s * 115);
    const echo = Math.round(48 + s * 68);
    this.eventCooldown = 0.24;
    this.playWaveform([52, 32, 85, 42, 60], [peak, 0, echo, 0, Math.round(echo * 0.55)]);
  }

  /**
   * Continuous tactile thrust & boost rumble updated each flight frame.
   * Respects event cooldowns so discrete liftoff/landing waveforms play cleanly.
   */
  public updateFlight(params: {
    dt: number;
    isBoosting: boolean;
    verticalThrust: number; // -1..1
    throttle: number; // 0..1
    speedRatio: number; // 0..1.5
    isLanded: boolean;
  }): void {
    if (!this.enabled) {
      this.wasBoosting = false;
      return;
    }

    if (this.eventCooldown > 0) {
      this.eventCooldown = Math.max(0, this.eventCooldown - params.dt);
    }

    // 1. Boost ignition + sustained afterburner rumble
    if (params.isBoosting && !this.wasBoosting) {
      this.playBoostIgnite();
      this.boostPulseTimer = 0;
    } else if (params.isBoosting && this.eventCooldown <= 0) {
      this.boostPulseTimer += params.dt;
      if (this.boostPulseTimer >= 0.125) {
        this.boostPulseTimer = 0;
        const speedScale = Math.min(1, params.speedRatio / 1.25);
        const amp = Math.round(92 + speedScale * 58);
        this.playOneShot(46, amp);
      }
    } else {
      this.boostPulseTimer = 0;
    }
    this.wasBoosting = params.isBoosting;

    // 2. Active VTOL vertical thrust tactile hum when climbing/descending hard
    if (!params.isBoosting && !params.isLanded && this.eventCooldown <= 0) {
      const vt = Math.abs(params.verticalThrust);
      if (vt > 0.45) {
        this.thrustPulseTimer += params.dt;
        if (this.thrustPulseTimer >= 0.165) {
          this.thrustPulseTimer = 0;
          const amp = Math.round(46 + vt * 34);
          this.playOneShot(26, amp);
        }
      } else {
        this.thrustPulseTimer = 0;
      }
    } else {
      this.thrustPulseTimer = 0;
    }
  }

  public cancel(): void {
    try {
      window.SkylineAndroid?.cancelHaptics?.();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {
      // Ignore
    }
  }
}
