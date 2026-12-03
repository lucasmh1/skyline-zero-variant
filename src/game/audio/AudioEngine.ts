import type {GameSettings, RadioStationId, ScannerChannelId} from '../types';
import {RADIO_ORDER, RadioEngine} from './RadioEngine';

const SFX_URLS = {
  turbineLoop: './audio/sfx_turbine_loop.mp3',
  boostLoop: './audio/sfx_boost_loop.mp3',
  liftoff: './audio/sfx_liftoff.mp3',
  touchdown: './audio/sfx_touchdown.mp3',
  checkpoint: './audio/sfx_checkpoint.mp3',
  missionComplete: './audio/sfx_mission_complete.mp3',
  accessDenied: './audio/sfx_access_denied.mp3',
  godmodeGranted: './audio/sfx_godmode_granted.mp3',
  discovery: './audio/sfx_discovery.mp3',
  stuntCombo: './audio/sfx_stunt_combo.mp3',
  sonicBoom: './audio/sfx_sonic_boom.mp3',
  dispatchAlert: './audio/sfx_dispatch_alert.mp3',
  flareDrop: './audio/sfx_flare_drop.mp3',
  cameraShutter: './audio/sfx_camera_shutter.mp3',
  ghostPb: './audio/sfx_ghost_pb.mp3',
  dispatchComplete: './audio/sfx_dispatch_complete.mp3',
  stadiumInterfere: './audio/sfx_stadium_interfere.mp3',
} as const;

type SfxKey = keyof typeof SFX_URLS;

/**
 * Hybrid Studio Sample + Procedural Web Audio Engine for SKYLINE ZERO.
 * Plays offline bundled Gemini Lyria MP3 propulsion loops & realistic SFX
 * (with automatic procedural Web Audio fallback), engineered for glitch-free
 * Android WebView playback with 20Hz lookahead throttling and exact zero gating.
 */
export class AudioEngine {
  public radio = new RadioEngine();
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Decoded Gemini Lyria studio SFX & propulsion buffers
  private sfxBuffers = new Map<SfxKey, AudioBuffer>();
  private turbineSampleSrc: AudioBufferSourceNode | null = null;
  private turbineSampleFilter: BiquadFilterNode | null = null;
  private turbineSampleVol: GainNode | null = null;

  private boostSampleSrc: AudioBufferSourceNode | null = null;
  private boostSampleFilter: BiquadFilterNode | null = null;
  private boostSampleVol: GainNode | null = null;

  // Continuous flight harmonic layer / fallback synthesis nodes
  private turbineOsc1: OscillatorNode | null = null;
  private turbineOsc2: OscillatorNode | null = null;
  private turbineFilter: BiquadFilterNode | null = null;
  private turbineVol: GainNode | null = null;

  private vtolOsc: OscillatorNode | null = null;
  private vtolLfo: OscillatorNode | null = null;
  private vtolFilter: BiquadFilterNode | null = null;
  private vtolVol: GainNode | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windVol: GainNode | null = null;

  private boostFilter: BiquadFilterNode | null = null;
  private boostVol: GainNode | null = null;
  private boostSubOsc: OscillatorNode | null = null;
  private boostSubFilter: BiquadFilterNode | null = null;
  private boostSubVol: GainNode | null = null;
  private lastBoostEngageMs = 0;

  private rainFilter: BiquadFilterNode | null = null;
  private rainVol: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private initialized = false;
  private flightAudioActive = false;
  private muted = false;
  private masterVolume = 0.75;
  private engineVolume = 0.65;
  private sfxVolume = 0.8;

  private lastFlightParamMs = 0;
  private lastWeatherParamMs = 0;

  public unlock(): void {
    if (!this.initialized) {
      this.initContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createSeamlessWarmNoise(ctx: AudioContext, seconds = 5): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
      data[i] = Math.max(-0.75, Math.min(0.75, pink));
    }

    const fadeLen = Math.min(Math.floor(ctx.sampleRate * 0.25), Math.floor(len / 4));
    for (let i = 0; i < fadeLen; i++) {
      const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeLen);
      const tailIdx = len - fadeLen + i;
      data[i] = data[i] * t + data[tailIdx] * (1 - t);
    }

    return buf;
  }

  private initContext(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx({latencyHint: 'playback'});
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -6;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.005;
      comp.release.value = 0.16;
      comp.connect(ctx.destination);
      this.compressor = comp;

      const mFilter = ctx.createBiquadFilter();
      mFilter.type = 'lowpass';
      mFilter.frequency.value = 12500;
      mFilter.Q.value = 0.5;
      mFilter.connect(comp);
      this.masterFilter = mFilter;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.masterVolume * 0.8;
      master.connect(mFilter);
      this.masterGain = master;

      const engGain = ctx.createGain();
      engGain.gain.value = this.engineVolume * 0.68;
      engGain.connect(master);
      this.engineGain = engGain;

      const sfx = ctx.createGain();
      sfx.gain.value = this.sfxVolume * 0.82;
      sfx.connect(master);
      this.sfxGain = sfx;

      // 1. Harmonic electric turbine foundation
      const tFilter = ctx.createBiquadFilter();
      tFilter.type = 'lowpass';
      tFilter.frequency.value = 240;
      tFilter.Q.value = 0.8;

      const tVol = ctx.createGain();
      tVol.gain.value = 0;
      tFilter.connect(tVol);
      tVol.connect(engGain);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.value = 82;
      osc1.connect(tFilter);
      osc1.start();

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 164;
      osc2.connect(tFilter);
      osc2.start();

      this.turbineOsc1 = osc1;
      this.turbineOsc2 = osc2;
      this.turbineFilter = tFilter;
      this.turbineVol = tVol;

      // 2. Silky VTOL Ducted-Fan low hum
      const vOsc = ctx.createOscillator();
      vOsc.type = 'sine';
      vOsc.frequency.value = 58;

      const vLfo = ctx.createOscillator();
      vLfo.type = 'sine';
      vLfo.frequency.value = 9;
      const vLfoGain = ctx.createGain();
      vLfoGain.gain.value = 2.2;
      vLfo.connect(vLfoGain);
      vLfoGain.connect(vOsc.frequency);

      const vFilter = ctx.createBiquadFilter();
      vFilter.type = 'lowpass';
      vFilter.frequency.value = 190;
      vFilter.Q.value = 0.7;

      const vVol = ctx.createGain();
      vVol.gain.value = 0;
      vOsc.connect(vFilter);
      vFilter.connect(vVol);
      vVol.connect(engGain);
      vOsc.start();
      vLfo.start();

      this.vtolOsc = vOsc;
      this.vtolLfo = vLfo;
      this.vtolFilter = vFilter;
      this.vtolVol = vVol;

      // 3. Seamless warm pink-noise buffer (strictly muted to 0.0 when idle/clear)
      const noiseBuffer = this.createSeamlessWarmNoise(ctx, 5);
      this.noiseBuffer = noiseBuffer;

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;

      const wFilter = ctx.createBiquadFilter();
      wFilter.type = 'lowpass';
      wFilter.frequency.value = 240;
      wFilter.Q.value = 0.55;

      const wVol = ctx.createGain();
      wVol.gain.value = 0;

      windSrc.connect(wFilter);
      wFilter.connect(wVol);
      wVol.connect(engGain);

      const bFilter = ctx.createBiquadFilter();
      bFilter.type = 'lowpass';
      bFilter.frequency.value = 420;
      bFilter.Q.value = 0.85;

      const bVol = ctx.createGain();
      bVol.gain.value = 0;

      windSrc.connect(bFilter);
      bFilter.connect(bVol);
      bVol.connect(engGain);

      // Deep chest-vibrating afterburner sub-roar oscillator
      const bSubOsc = ctx.createOscillator();
      bSubOsc.type = 'sawtooth';
      bSubOsc.frequency.value = 58;

      const bSubFilter = ctx.createBiquadFilter();
      bSubFilter.type = 'lowpass';
      bSubFilter.frequency.value = 180;
      bSubFilter.Q.value = 1.2;

      const bSubVol = ctx.createGain();
      bSubVol.gain.value = 0;

      bSubOsc.connect(bSubFilter);
      bSubFilter.connect(bSubVol);
      bSubVol.connect(engGain);
      bSubOsc.start();

      const rFilter = ctx.createBiquadFilter();
      rFilter.type = 'bandpass';
      rFilter.frequency.value = 760;
      rFilter.Q.value = 0.5;

      const rVol = ctx.createGain();
      rVol.gain.value = 0;

      windSrc.connect(rFilter);
      rFilter.connect(rVol);
      rVol.connect(engGain);

      windSrc.start();

      this.windSource = windSrc;
      this.windFilter = wFilter;
      this.windVol = wVol;
      this.boostFilter = bFilter;
      this.boostVol = bVol;
      this.boostSubOsc = bSubOsc;
      this.boostSubFilter = bSubFilter;
      this.boostSubVol = bSubVol;
      this.rainFilter = rFilter;
      this.rainVol = rVol;

      this.radio.attach(ctx, master);
      this.initialized = true;

      // Preload offline Gemini Lyria studio SFX & propulsion loops
      void this.preloadStudioSfx();
    } catch {
      this.initialized = false;
    }
  }

  private async preloadStudioSfx(): Promise<void> {
    if (!this.ctx) return;
    const entries = Object.entries(SFX_URLS) as [SfxKey, string][];
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const raw = await res.arrayBuffer();
          if (!this.ctx || raw.byteLength < 2048) return;
          const decoded = await this.ctx.decodeAudioData(raw.slice(0));
          this.sfxBuffers.set(key, decoded);
          if (key === 'turbineLoop') {
            this.attachTurbineSampleLoop(decoded);
          } else if (key === 'boostLoop') {
            this.attachBoostSampleLoop(decoded);
          }
        } catch {
          // Keep clean procedural fallback silently
        }
      }),
    );
  }

  private attachTurbineSampleLoop(buffer: AudioBuffer): void {
    if (!this.ctx || !this.engineGain || this.turbineSampleSrc) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = 0.85;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 900;
    filt.Q.value = 0.6;

    const vol = this.ctx.createGain();
    vol.gain.value = 0;

    src.connect(filt);
    filt.connect(vol);
    vol.connect(this.engineGain);
    src.start();

    this.turbineSampleSrc = src;
    this.turbineSampleFilter = filt;
    this.turbineSampleVol = vol;
  }

  private attachBoostSampleLoop(buffer: AudioBuffer): void {
    if (!this.ctx || !this.engineGain || this.boostSampleSrc) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = 0.96;

    // Shape studio boost loop warmly so it fuses seamlessly with the procedural afterburner core
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1050;
    filt.Q.value = 0.65;

    const vol = this.ctx.createGain();
    vol.gain.value = 0;

    src.connect(filt);
    filt.connect(vol);
    vol.connect(this.engineGain);
    src.start();

    this.boostSampleSrc = src;
    this.boostSampleFilter = filt;
    this.boostSampleVol = vol;
  }

  private playStudioSample(
    key: SfxKey,
    volume: number,
    playbackRate = 1.0,
    maxDurationSec?: number,
  ): boolean {
    if (!this.ctx || !this.sfxGain) return false;
    const buf = this.sfxBuffers.get(key);
    if (!buf) return false;

    const now = this.ctx.currentTime + 0.006;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(playbackRate, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.014);

    const dur = maxDurationSec ? Math.min(buf.duration / playbackRate, maxDurationSec) : buf.duration / playbackRate;
    if (dur > 0.25) {
      g.gain.setValueAtTime(volume, now + dur - 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }

    src.connect(g);
    g.connect(this.sfxGain);
    src.onended = () => {
      try {
        src.disconnect();
        g.disconnect();
      } catch {
        // ignore
      }
    };
    src.start(now);
    if (maxDurationSec) {
      src.stop(now + dur + 0.02);
    }
    return true;
  }

  public applySettings(settings: GameSettings): void {
    this.muted = settings.muted;
    this.masterVolume = settings.masterVolume;
    this.engineVolume = settings.engineVolume;
    this.sfxVolume = settings.sfxVolume;

    this.radio.setVolumes(settings.radioVolume, settings.masterVolume, settings.muted);
    this.radio.setStation(settings.radioStation, false);

    if (!this.ctx || !this.masterGain || !this.engineGain || !this.sfxGain) return;
    const t = this.ctx.currentTime + 0.012;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume * 0.8, t, 0.06);
    this.engineGain.gain.setTargetAtTime(this.engineVolume * 0.68, t, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.82, t, 0.06);
  }

  public setScannerOnlyMode(enabled: boolean): void {
    this.radio.setScannerOnlyMode(enabled);
  }

  public setScannerChannel(ch: ScannerChannelId): void {
    this.unlock();
    this.radio.setScannerChannel(ch, true);
    if (ch !== 'off') {
      this.radio.setPlaying(true);
    }
  }

  public cycleScannerChannel(): ScannerChannelId {
    this.unlock();
    const next = this.radio.cycleScannerChannel();
    if (next !== 'off') {
      this.radio.setPlaying(true);
    }
    return next;
  }

  public setRadioStation(station: RadioStationId): void {
    this.unlock();
    if (this.radio.isScannerOnlyMode()) return;
    this.radio.setStation(station, true);
    if (station !== 'off') {
      this.radio.setPlaying(true);
    }
  }

  public cycleRadioStation(): RadioStationId {
    this.unlock();
    if (this.radio.isScannerOnlyMode()) return 'off';
    const cur = this.radio.getStation();
    const next = RADIO_ORDER[(RADIO_ORDER.indexOf(cur) + 1) % RADIO_ORDER.length];
    this.radio.setStation(next, true);
    if (next !== 'off') {
      this.radio.setPlaying(true);
    }
    return next;
  }

  public setFlightAudioActive(active: boolean): void {
    this.flightAudioActive = active;
    this.radio.setPlaying(active);
    if (!active && this.ctx) {
      const t = this.ctx.currentTime + 0.012;
      this.turbineVol?.gain.setTargetAtTime(0, t, 0.08);
      this.vtolVol?.gain.setTargetAtTime(0, t, 0.08);
      this.windVol?.gain.setTargetAtTime(0, t, 0.08);
      this.boostVol?.gain.setTargetAtTime(0, t, 0.08);
      this.boostSubVol?.gain.setTargetAtTime(0, t, 0.08);
      this.rainVol?.gain.setTargetAtTime(0, t, 0.1);
      this.turbineSampleVol?.gain.setTargetAtTime(0, t, 0.08);
      this.boostSampleVol?.gain.setTargetAtTime(0, t, 0.08);
    }
  }

  public updateWeatherAmbience(rainIntensity: number, fogIntensity: number): void {
    if (!this.initialized || !this.ctx || !this.flightAudioActive) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWeatherParamMs < 90) return;
    this.lastWeatherParamMs = nowMs;

    const t = this.ctx.currentTime + 0.015;
    const targetFreq = rainIntensity > 0.15 ? 840 : 400;
    const targetGain =
      rainIntensity > 0.05
        ? rainIntensity * 0.052
        : fogIntensity > 0.15
          ? fogIntensity * 0.012
          : 0;
    this.rainFilter?.frequency.setTargetAtTime(targetFreq, t, 0.28);
    this.rainVol?.gain.setTargetAtTime(targetGain, t, 0.28);
  }

  public updateFlight(params: {
    speedRatio: number; // 0..1.5
    throttle: number; // 0..1
    verticalEffort: number; // 0..1
    isBoosting: boolean;
    isLanded: boolean;
  }): void {
    if (!this.initialized || !this.ctx || !this.flightAudioActive) return;

    const nowMs = performance.now();
    if (nowMs - this.lastFlightParamMs < 48) return;
    this.lastFlightParamMs = nowMs;

    const t = this.ctx.currentTime + 0.012;
    const sp = Math.max(0, Math.min(1.5, params.speedRatio));
    const thr = Math.max(0, Math.min(1, params.throttle));
    const vt = Math.max(0, Math.min(1, params.verticalEffort));
    const idleFactor = params.isLanded ? 0.22 : 1.0;
    const hasTurbineSample = Boolean(this.turbineSampleSrc && this.turbineSampleVol);
    const hasBoostSample = Boolean(this.boostSampleSrc && this.boostSampleVol);

    // Real studio Gemini Lyria VTOL turbine soundscape (pitch-shifted smoothly by speed & thrust)
    if (hasTurbineSample && this.turbineSampleSrc && this.turbineSampleFilter && this.turbineSampleVol) {
      const rate = 0.78 + sp * 0.42 + thr * 0.16 + vt * 0.12 + (params.isBoosting ? 0.18 : 0);
      this.turbineSampleSrc.playbackRate.setTargetAtTime(rate, t, 0.09);
      this.turbineSampleFilter.frequency.setTargetAtTime(
        650 + sp * 1700 + vt * 500 + (params.isBoosting ? 900 : 0),
        t,
        0.09,
      );
      this.turbineSampleVol.gain.setTargetAtTime(
        (0.11 + thr * 0.12 + sp * 0.1 + vt * 0.08) * idleFactor,
        t,
        0.1,
      );
    }

    // Filtered studio texture layer blended cleanly beneath the primary afterburner core
    if (hasBoostSample && this.boostSampleSrc && this.boostSampleFilter && this.boostSampleVol) {
      this.boostSampleSrc.playbackRate.setTargetAtTime(0.92 + sp * 0.24, t, 0.07);
      this.boostSampleFilter.frequency.setTargetAtTime(
        params.isBoosting ? 980 + sp * 480 : 380,
        t,
        0.07,
      );
      this.boostSampleVol.gain.setTargetAtTime(params.isBoosting ? 0.14 : 0, t, 0.055);
    }

    // Subtle harmonic sub-foundation (or full fallback when studio samples aren't loaded)
    const synthScale = hasTurbineSample ? 0.32 : 1.0;
    const baseFreq = 72 + sp * 130 + thr * 40 + (params.isBoosting ? 58 : 0);
    this.turbineOsc1?.frequency.setTargetAtTime(baseFreq, t, 0.085);
    this.turbineOsc2?.frequency.setTargetAtTime(baseFreq * 2.004, t, 0.085);
    this.turbineFilter?.frequency.setTargetAtTime(
      230 + sp * 520 + (params.isBoosting ? 460 : 0),
      t,
      0.085,
    );
    this.turbineVol?.gain.setTargetAtTime(
      (0.028 + thr * 0.04 + sp * 0.03) * idleFactor * synthScale,
      t,
      0.09,
    );

    const hoverRatio = Math.max(0, 1 - sp * 0.85);
    const vFreq = 52 + vt * 34 + hoverRatio * 12;
    this.vtolOsc?.frequency.setTargetAtTime(vFreq, t, 0.085);
    this.vtolLfo?.frequency.setTargetAtTime(8 + vt * 6, t, 0.12);
    this.vtolVol?.gain.setTargetAtTime(
      (0.016 + hoverRatio * 0.032 + vt * 0.042) * idleFactor * synthScale,
      t,
      0.09,
    );

    // Smooth aerodynamic air rush — exact 0.0 when parked or slow
    const airFactor = Math.max(0, (sp - 0.12) / 1.38);
    this.windFilter?.frequency.setTargetAtTime(
      210 + airFactor * 520 + (params.isBoosting ? 360 : 0),
      t,
      0.09,
    );
    this.windVol?.gain.setTargetAtTime(
      airFactor > 0.01 ? airFactor * airFactor * (params.isBoosting ? 0.13 : 0.09) : 0,
      t,
      0.09,
    );

    // Primary pressurized afterburner jet roar + chest-rattling sub-turbine rumble (always crisp & seamless)
    this.boostFilter?.frequency.setTargetAtTime(
      params.isBoosting ? 620 + sp * 680 : 220,
      t,
      0.055,
    );
    this.boostVol?.gain.setTargetAtTime(params.isBoosting ? 0.24 : 0, t, 0.05);

    this.boostSubOsc?.frequency.setTargetAtTime(54 + sp * 32, t, 0.065);
    this.boostSubFilter?.frequency.setTargetAtTime(
      params.isBoosting ? 185 + sp * 110 : 90,
      t,
      0.06,
    );
    this.boostSubVol?.gain.setTargetAtTime(params.isBoosting ? 0.14 : 0, t, 0.05);
  }

  public playLiftoff(): void {
    this.unlock();
    if (this.playStudioSample('liftoff', 0.44, 1.0, 2.5)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.01;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(75, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.34);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.34);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playUiConfirm(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    [523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.07, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playCheckpoint(comboIndex = 0): void {
    this.unlock();
    const pitchBoost = Math.pow(2, Math.min(8, comboIndex) / 24);
    if (this.playStudioSample('checkpoint', 0.42, pitchBoost, 1.5)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const semitone = Math.min(12, comboIndex);
    const base = 523.25 * Math.pow(2, semitone / 12);
    [base, base * 1.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.06;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.31);
    });
  }

  public playTouchdown(soft = true): void {
    this.unlock();
    if (this.playStudioSample('touchdown', soft ? 0.38 : 0.56, soft ? 1.02 : 0.86, 1.7)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(soft ? 115 : 86, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(soft ? 0.13 : 0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCollision(intensity = 0.6): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(102, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    filter.type = 'lowpass';
    filter.frequency.value = 300;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.22, 0.1 + intensity * 0.12), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playMissionComplete(success: boolean): void {
    this.unlock();
    if (success && this.playStudioSample('missionComplete', 0.48, 1.0, 3.6)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.01;
    const notes = success
      ? [392.0, 493.88, 587.33, 783.99]
      : [311.13, 277.18, 220.0];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /**
   * Plays a blaring dual-tone intrusion siren layered with the "ACCESS DENIED" voice alert.
   */
  public playAccessDeniedAlarm(): void {
    this.unlock();
    if (this.muted) return;

    // 1. Play studio Gemini TTS "Access denied!" voice clip (with Web Speech fallback)
    const playedVoice = this.playStudioSample('accessDenied', 0.98, 1.0, 4.5);
    if (!playedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('Access denied!');
        utter.rate = 0.96;
        utter.pitch = 0.72;
        utter.volume = Math.min(1, this.masterVolume * this.sfxVolume + 0.25);
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore if speech synthesis unavailable
      }
    }

    // 2. Synthesize urgent blaring security klaxon siren (4 sweeping high-low pulses over ~2.3s)
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.01;
    const totalDur = 2.25;

    const oscMain = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscMain.type = 'sawtooth';
    oscSub.type = 'triangle';

    filter.type = 'bandpass';
    filter.frequency.value = 980;
    filter.Q.value = 1.7;

    // Alternating urgent two-tone / wailing siren pulses
    const pulseLen = 0.54;
    for (let i = 0; i < 4; i++) {
      const t0 = now + i * pulseLen;
      const tMid = t0 + 0.24;
      const tEnd = t0 + 0.48;
      oscMain.frequency.setValueAtTime(520, t0);
      oscMain.frequency.linearRampToValueAtTime(980, tMid);
      oscMain.frequency.linearRampToValueAtTime(560, tEnd);

      oscSub.frequency.setValueAtTime(260, t0);
      oscSub.frequency.linearRampToValueAtTime(490, tMid);
      oscSub.frequency.linearRampToValueAtTime(280, tEnd);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.24, t0 + 0.035);
      gain.gain.setValueAtTime(0.22, tEnd - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + pulseLen - 0.02);
    }

    oscMain.connect(filter);
    oscSub.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    oscMain.onended = () => {
      try {
        oscMain.disconnect();
        oscSub.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    oscMain.start(now);
    oscSub.start(now);
    oscMain.stop(now + totalDur);
    oscSub.stop(now + totalDur);
  }

  /**
   * Plays ascending sci-fi power-up chord + "Override accepted. God mode enabled." voice clip.
   */
  public playGodmodeUnlocked(): void {
    this.unlock();
    if (this.muted) return;

    const playedVoice = this.playStudioSample('godmodeGranted', 0.96, 1.0, 7.2);
    if (!playedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          'Override accepted. God mode enabled.',
        );
        utter.rate = 0.98;
        utter.pitch = 0.85;
        utter.volume = Math.min(1, this.masterVolume * this.sfxVolume + 0.2);
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    }

    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.01;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.075;
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  /**
   * Procedural distance-delayed rolling thunderclap & electrostatic crack.
   * Uses speed-of-sound delay (~343 m/s) and layered low-pass noise + sub-bass boom.
   */
  public playThunder(distanceM = 420, intensity = 0.85): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const clampedIntensity = Math.max(0.25, Math.min(1, intensity));
    const soundDelaySec = Math.max(0.08, Math.min(1.45, distanceM / 343));
    const start = ctx.currentTime + soundDelaySec;
    const totalDur = 3.6 + clampedIntensity * 1.9;

    // Layer 1: Deep rolling cloud-to-ground thunder body with undulating echo waves
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    rumbleSrc.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.Q.value = 1.25;
    rumbleFilter.frequency.setValueAtTime(340 + clampedIntensity * 320, start);
    rumbleFilter.frequency.exponentialRampToValueAtTime(115, start + 0.55);
    rumbleFilter.frequency.linearRampToValueAtTime(175, start + 1.15);
    rumbleFilter.frequency.exponentialRampToValueAtTime(48, start + totalDur);

    const rumbleGain = ctx.createGain();
    const peakVol = (0.34 + clampedIntensity * 0.42) * Math.max(0.35, 1 - distanceM / 1200);
    rumbleGain.gain.setValueAtTime(0.0001, start);
    rumbleGain.gain.linearRampToValueAtTime(peakVol, start + 0.06);
    rumbleGain.gain.exponentialRampToValueAtTime(peakVol * 0.46, start + 0.58);
    rumbleGain.gain.linearRampToValueAtTime(peakVol * 0.72, start + 1.12);
    rumbleGain.gain.exponentialRampToValueAtTime(peakVol * 0.28, start + 2.25);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, start + totalDur);

    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.sfxGain);
    rumbleSrc.onended = () => {
      try {
        rumbleSrc.disconnect();
        rumbleFilter.disconnect();
        rumbleGain.disconnect();
      } catch {
        // ignore
      }
    };
    rumbleSrc.start(start, Math.random() * 2.5);
    rumbleSrc.stop(start + totalDur + 0.05);

    // Layer 2: Sharp electrostatic lightning crack + sub-bass boom on close/medium strikes
    if (distanceM < 560) {
      const prox = 1 - distanceM / 560;
      const crackSrc = ctx.createBufferSource();
      crackSrc.buffer = this.noiseBuffer;

      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'bandpass';
      crackFilter.Q.value = 0.85;
      crackFilter.frequency.setValueAtTime(1550, start);
      crackFilter.frequency.exponentialRampToValueAtTime(220, start + 0.42);

      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, start);
      crackGain.gain.linearRampToValueAtTime(0.32 * prox * clampedIntensity, start + 0.014);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);

      crackSrc.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(this.sfxGain);
      crackSrc.onended = () => {
        try {
          crackSrc.disconnect();
          crackFilter.disconnect();
          crackGain.disconnect();
        } catch {
          // ignore
        }
      };
      crackSrc.start(start, Math.random() * 2.0);
      crackSrc.stop(start + 0.52);

      // Low-frequency pressure thump (52Hz -> 28Hz)
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(54, start);
      subOsc.frequency.exponentialRampToValueAtTime(26, start + 0.65);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.0001, start);
      subGain.gain.linearRampToValueAtTime(0.24 * prox * clampedIntensity, start + 0.035);
      subGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.78);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);
      subOsc.onended = () => {
        try {
          subOsc.disconnect();
          subGain.disconnect();
        } catch {
          // ignore
        }
      };
      subOsc.start(start);
      subOsc.stop(start + 0.82);
    }
  }

  public playDiscovery(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('discovery', 0.62, 1.0, 2.3)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.008;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.08;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playStuntCombo(multiplier = 1): void {
    this.unlock();
    if (this.muted) return;
    const rate = 0.96 + Math.min(8, multiplier) * 0.045;
    if (this.playStudioSample('stuntCombo', 0.48, rate, 1.45)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const base = 440 * Math.pow(2, Math.min(10, multiplier) / 12);
    [base, base * 1.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.18);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /**
   * Visceral fighter-jet afterburner ignition kick ("FOOM!") fired immediately when pressing Boost.
   * Combines a chest-thumping sub-bass pressure drop, combustion ignition burst, and turbine spool-up.
   */
  public playBoostEngage(speedRatio = 0.5): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBoostEngageMs < 240) return;
    this.lastBoostEngageMs = nowMs;

    const now = this.ctx.currentTime + 0.005;
    const sp = Math.max(0, Math.min(1.5, speedRatio));

    // 1. Sub-bass afterburner ignition pressure thump (pins you into the cockpit seat)
    const kickOsc = this.ctx.createOscillator();
    const kickGain = this.ctx.createGain();
    kickOsc.type = 'sine';
    kickOsc.frequency.setValueAtTime(118 + sp * 24, now);
    kickOsc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
    kickGain.gain.setValueAtTime(0.0001, now);
    kickGain.gain.linearRampToValueAtTime(0.34, now + 0.012);
    kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    kickOsc.connect(kickGain);
    kickGain.connect(this.sfxGain);
    kickOsc.onended = () => {
      try {
        kickOsc.disconnect();
        kickGain.disconnect();
      } catch {
        // ignore
      }
    };
    kickOsc.start(now);
    kickOsc.stop(now + 0.42);

    // 2. Pressurized combustion chamber blast (swept warm lowpass burst)
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 1.6;
      filt.frequency.setValueAtTime(2900, now);
      filt.frequency.exponentialRampToValueAtTime(340, now + 0.44);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.32, now + 0.018);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          ng.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now, Math.random() * 2.2);
      src.stop(now + 0.52);
    }

    // 3. Crisp turbine spool-up harmonic rise
    const spoolOsc = this.ctx.createOscillator();
    const spoolFilt = this.ctx.createBiquadFilter();
    const spoolGain = this.ctx.createGain();
    spoolOsc.type = 'triangle';
    spoolOsc.frequency.setValueAtTime(165 + sp * 60, now);
    spoolOsc.frequency.exponentialRampToValueAtTime(480 + sp * 140, now + 0.34);
    spoolFilt.type = 'lowpass';
    spoolFilt.frequency.value = 1400;
    spoolGain.gain.setValueAtTime(0.0001, now);
    spoolGain.gain.linearRampToValueAtTime(0.095, now + 0.045);
    spoolGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    spoolOsc.connect(spoolFilt);
    spoolFilt.connect(spoolGain);
    spoolGain.connect(this.sfxGain);
    spoolOsc.onended = () => {
      try {
        spoolOsc.disconnect();
        spoolFilt.disconnect();
        spoolGain.disconnect();
      } catch {
        // ignore
      }
    };
    spoolOsc.start(now);
    spoolOsc.stop(now + 0.44);
  }

  /**
   * Tactile pneumatic wastegate & turbine relief exhale when releasing afterburner Boost.
   */
  public playBoostRelease(): void {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.2;
      filt.frequency.setValueAtTime(1120, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.32);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.14, now + 0.025);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          ng.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now, Math.random() * 2.0);
      src.stop(now + 0.4);
    }

    const downOsc = this.ctx.createOscillator();
    const downGain = this.ctx.createGain();
    downOsc.type = 'sine';
    downOsc.frequency.setValueAtTime(300, now);
    downOsc.frequency.exponentialRampToValueAtTime(105, now + 0.28);
    downGain.gain.setValueAtTime(0.0001, now);
    downGain.gain.linearRampToValueAtTime(0.065, now + 0.02);
    downGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    downOsc.connect(downGain);
    downGain.connect(this.sfxGain);
    downOsc.onended = () => {
      try {
        downOsc.disconnect();
        downGain.disconnect();
      } catch {
        // ignore
      }
    };
    downOsc.start(now);
    downOsc.stop(now + 0.34);
  }

  public playSonicBoom(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('sonicBoom', 0.68, 1.0, 2.1)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    // Sub-bass pressure wave punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.48);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.6);

    // Shockwave air snap burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1400, now);
      filt.frequency.exponentialRampToValueAtTime(160, now + 0.52);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.26, now + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          ng.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now, Math.random() * 2.0);
      src.stop(now + 0.66);
    }
  }

  public playDispatchAlert(): void {
    this.unlock();
    if (this.muted) return;
    // Always add a crisp 2-beep tactical radio squelch chirp before the voice
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime + 0.006;
      [880, 1174.66].forEach((freq, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + i * 0.095;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
        };
        osc.start(t);
        osc.stop(t + 0.095);
      });
    }
    this.playStudioSample('dispatchAlert', 0.86, 1.0, 5.2);
  }

  public playDispatchComplete(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('dispatchComplete', 0.88, 1.0, 5.2)) return;
    this.playMissionComplete(true);
  }

  public playFlareDrop(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('flareDrop', 0.62, 1.0, 2.0)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 1800;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now + 0.06);
      ng.gain.linearRampToValueAtTime(0.14, now + 0.16);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now + 0.06, Math.random() * 2);
      src.stop(now + 1.3);
    }
  }

  public playCameraShutter(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('cameraShutter', 0.68, 1.0, 0.75)) return;
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.004;
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 2800;
      filt.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.24, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now, Math.random() * 2);
      src.stop(now + 0.11);
    }
  }

  public playGhostPb(): void {
    this.unlock();
    if (this.muted) return;
    if (this.playStudioSample('ghostPb', 0.56, 1.0, 1.9)) return;
    this.playDiscovery();
  }

  /**
   * Sleek crystalline notification chime when a new game update is detected on load.
   */
  public playUpdateAvailableChime(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.008;
    const notes = [659.25, 987.77, 1318.51]; // E5 -> B5 -> E6 airy modern chime
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.095 - idx * 0.012, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  /**
   * Tactile rising data-sync tick during the update splash progress stages.
   */
  public playUpdateProgressTick(progressPct: number): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.005;
    const norm = Math.max(0, Math.min(1, progressPct / 100));
    const freq = 340 + norm * 580;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Uplifting aerospace lock-in chord when the update bar completes 100%.
   */
  public playUpdateCompleteFanfare(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.006;
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66]; // Cmaj9 shimmer
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  /**
   * Masculine, chiseled "Precision Detail Bay" refresh audio:
   * Pressurized hydro-blade sweep + grounded rubber-on-glass squeak friction + organic wet foam pops + steel gleam punch.
   */
  public playSqueakyCleanSweep(): void {
    this.unlock();
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + 0.01;

    // 1. Weighted pressurized hydro-wash & titanium squeegee blade cut across tempered glass
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 1.25;
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(2800, now + 0.46);
      filt.frequency.exponentialRampToValueAtTime(640, now + 1.05);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.14);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filt.disconnect();
          ng.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now, Math.random() * 1.5);
      src.stop(now + 1.15);
    }

    // 2. Grounded, crisp twin rubber-on-glass friction squeaks (tight & weighty, not high-pitched/cutesy)
    const squeaks = [
      {offset: 0.26, fStart: 1180, fPeak: 1760, fEnd: 1440, dur: 0.14},
      {offset: 0.48, fStart: 1380, fPeak: 2040, fEnd: 1620, dur: 0.15},
    ];
    for (const sq of squeaks) {
      const t = now + sq.offset;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(sq.fStart, t);
      osc.frequency.exponentialRampToValueAtTime(sq.fPeak, t + sq.dur * 0.52);
      osc.frequency.exponentialRampToValueAtTime(sq.fEnd, t + sq.dur);
      filt.type = 'bandpass';
      filt.frequency.value = sq.fPeak;
      filt.Q.value = 3.8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.115, t + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sq.dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          filt.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + sq.dur + 0.02);
    }

    // 3. Realistic staggered wet foam bubble pops drifting behind the blade
    const pops = [
      {offset: 0.56, f0: 360, f1: 740, vol: 0.07},
      {offset: 0.67, f0: 440, f1: 920, vol: 0.065},
      {offset: 0.78, f0: 320, f1: 680, vol: 0.072},
      {offset: 0.91, f0: 510, f1: 1060, vol: 0.06},
      {offset: 1.04, f0: 390, f1: 820, vol: 0.055},
    ];
    for (const pop of pops) {
      const t = now + pop.offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pop.f0, t);
      osc.frequency.exponentialRampToValueAtTime(pop.f1, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(pop.vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.072);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.085);
    }

    // 4. Chiseled steel-precision resonance punch + metallic diamond-cut gleam chord
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now + 0.76);
    subOsc.frequency.exponentialRampToValueAtTime(52, now + 1.25);
    subGain.gain.setValueAtTime(0.0001, now + 0.76);
    subGain.gain.linearRampToValueAtTime(0.16, now + 0.79);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.onended = () => {
      try {
        subOsc.disconnect();
        subGain.disconnect();
      } catch {
        // ignore
      }
    };
    subOsc.start(now + 0.76);
    subOsc.stop(now + 1.38);

    const gleamFreqs = [880.0, 1318.51, 1760.0, 2637.02];
    gleamFreqs.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + 0.78 + i * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075 - i * 0.01, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  /**
   * Loud Sports Stadium Penalty Horn / Arena Scoreboard Buzzer + PA announcement: "Please do not interfere."
   */
  public playStadiumPenaltyBuzzer(): void {
    this.unlock();
    if (this.muted) return;

    // 1. Loud multi-harmonic sports arena scoreboard penalty buzzer (0.0s -> 1.15s)
    if (this.ctx && this.sfxGain) {
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.01;
      const dur = 1.12;

      const hornFilter = ctx.createBiquadFilter();
      hornFilter.type = 'bandpass';
      hornFilter.frequency.value = 640;
      hornFilter.Q.value = 1.15;

      const masterBuzzGain = ctx.createGain();
      masterBuzzGain.gain.setValueAtTime(0.0001, now);
      masterBuzzGain.gain.linearRampToValueAtTime(0.28, now + 0.025);
      masterBuzzGain.gain.setValueAtTime(0.26, now + dur - 0.14);
      masterBuzzGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      // Gritty dissonant arena buzzer stack (classic basketball/hockey/football penalty horn)
      const freqs: {f: number; type: OscillatorType; w: number}[] = [
        {f: 130.81, type: 'sawtooth', w: 0.42},
        {f: 134.2, type: 'square', w: 0.28},
        {f: 196.0, type: 'sawtooth', w: 0.25},
        {f: 261.63, type: 'square', w: 0.18},
      ];

      const oscs: OscillatorNode[] = [];
      for (const spec of freqs) {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = spec.type;
        osc.frequency.setValueAtTime(spec.f, now);
        og.gain.value = spec.w;
        osc.connect(og);
        og.connect(hornFilter);
        osc.start(now);
        osc.stop(now + dur + 0.04);
        oscs.push(osc);
      }

      hornFilter.connect(masterBuzzGain);
      masterBuzzGain.connect(this.sfxGain);

      oscs[0].onended = () => {
        try {
          oscs.forEach((o) => o.disconnect());
          hornFilter.disconnect();
          masterBuzzGain.disconnect();
        } catch {
          // ignore
        }
      };
    }

    // 2. Authoritative Stadium PA Voice Announcement ("Please do not interfere.") right after horn hits
    window.setTimeout(() => {
      if (this.muted) return;
      const playedStudio = this.playStudioSample('stadiumInterfere', 1.0, 1.0, 4.2);
      if (!playedStudio && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance('Please do not interfere.');
          utter.rate = 0.92;
          utter.pitch = 0.78;
          utter.volume = Math.min(1, this.masterVolume * this.sfxVolume + 0.28);
          window.speechSynthesis.speak(utter);
        } catch {
          // Ignore if speech synthesis unavailable
        }
      }
    }, 520);
  }

  /**
   * High-energy harmonic synth surge + pneumatic slipstream whoosh when flying through an Aero-Boost Ring.
   */
  public playRingBoostChime(streak = 1): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.005;
    const semiShift = Math.min(7, Math.max(0, streak - 1));
    const pitchMul = Math.pow(2, semiShift / 12);

    // 1. Bright ascending 3-note futuristic chord arpeggio
    const freqs = [523.25, 659.25, 1046.5];
    freqs.forEach((baseFreq, i) => {
      if (!this.sfxGain) return;
      const t = now + i * 0.042;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * pitchMul, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * pitchMul * 1.12, t + 0.24);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.125 - i * 0.018, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.4);
    });

    // 2. Pressurized slipstream jet rush sweep
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(680, now + 0.38);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      src.onended = () => {
        try {
          src.disconnect();
          filter.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now);
      src.stop(now + 0.45);
    }
  }

  /**
   * Deep aerial firework shell detonation boom + crisp shimmering starburst crackle tail.
   */
  public playFireworkBurst(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.005;

    // 1. Sub-bass aerial shell percussion thump
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(145 + Math.random() * 28, now);
    boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    boomOsc.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boomOsc.onended = () => {
      try {
        boomOsc.disconnect();
        boomGain.disconnect();
      } catch {
        // ignore
      }
    };
    boomOsc.start(now);
    boomOsc.stop(now + 0.5);

    // 2. Concussive airburst + high-frequency crackle fizz
    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.52);

      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(0.18, now + 0.015);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      burst.connect(lp);
      lp.connect(bg);
      bg.connect(this.sfxGain);
      burst.onended = () => {
        try {
          burst.disconnect();
          lp.disconnect();
          bg.disconnect();
        } catch {
          // ignore
        }
      };
      burst.start(now);
      burst.stop(now + 0.62);

      // 4 crisp staggered starlight crackle pops
      for (let i = 0; i < 4; i++) {
        const popT = now + 0.14 + i * 0.085 + Math.random() * 0.04;
        const crackle = ctx.createBufferSource();
        crackle.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2600 + i * 350, popT);

        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, popT);
        cg.gain.linearRampToValueAtTime(0.068, popT + 0.006);
        cg.gain.exponentialRampToValueAtTime(0.0001, popT + 0.08);

        crackle.connect(hp);
        hp.connect(cg);
        cg.connect(this.sfxGain);
        crackle.onended = () => {
          try {
            crackle.disconnect();
            hp.disconnect();
            cg.disconnect();
          } catch {
            // ignore
          }
        };
        crackle.start(popT);
        crackle.stop(popT + 0.095);
      }
    }
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public dispose(): void {
    try {
      this.radio.dispose();
      this.turbineSampleSrc?.stop();
      this.boostSampleSrc?.stop();
      this.turbineOsc1?.stop();
      this.turbineOsc2?.stop();
      this.vtolOsc?.stop();
      this.vtolLfo?.stop();
      this.boostSubOsc?.stop();
      this.windSource?.stop();
      this.vtolFilter?.disconnect();
      this.boostSampleFilter?.disconnect();
      this.boostSubFilter?.disconnect();
      this.masterFilter?.disconnect();
      this.compressor?.disconnect();
      void this.ctx?.close();
    } catch {
      // ignore close errors
    }
    this.initialized = false;
  }
}
