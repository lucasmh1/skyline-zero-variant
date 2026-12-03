import type {RadioStationId, ScannerChannelId} from '../types';

export interface RadioStationInfo {
  id: Exclude<RadioStationId, 'off'>;
  frequency: string;
  name: string;
  vibe: 'Upbeat' | 'Cruising' | 'Elegant' | 'Rock' | 'Hip-Hop' | 'Country' | 'Talk Show';
  tagline: string;
  bpm: number;
  accentHex: string;
  tracks: {title: string; artist: string}[];
}

export interface ScannerChannelInfo {
  id: Exclude<ScannerChannelId, 'off'>;
  frequency: string;
  name: string;
  agency: string;
  clipIds: string[];
}

export const SCANNER_CHANNELS: ScannerChannelInfo[] = [
  {
    id: 'metro_tac',
    frequency: '154.92 MHz',
    name: 'METRO TAC-1',
    agency: 'Police & Air-Patrol Dispatch',
    clipIds: [
      'scanner_tac_1',
      'scanner_tac_3',
      'scanner_tac_5',
      'scanner_tac_6',
      'scanner_tac_10',
      'scanner_tac_11',
    ],
  },
  {
    id: 'air_patrol',
    frequency: '128.45 MHz',
    name: 'COASTAL ATC',
    agency: 'Pacifica Tower & Naval Guard',
    clipIds: [
      'scanner_tac_2',
      'scanner_tac_6',
      'scanner_tac_7',
      'scanner_tac_8',
      'scanner_tac_12',
      'scanner_tac_1',
    ],
  },
  {
    id: 'harbor_sec',
    frequency: '162.18 MHz',
    name: 'SIERRA NET',
    agency: 'Alpine Radar, Dam & Harbor Patrol',
    clipIds: [
      'scanner_tac_4',
      'scanner_tac_8',
      'scanner_tac_9',
      'scanner_tac_12',
      'scanner_tac_3',
      'scanner_tac_10',
    ],
  },
];

export const SCANNER_ORDER: ScannerChannelId[] = [
  'metro_tac',
  'air_patrol',
  'harbor_sec',
  'off',
];

const SCANNER_CLIPS: Record<string, {url: string; callsign: string; transcript: string}> = {
  scanner_tac_1: {
    url: './audio/scanner_tac_1.mp3',
    callsign: 'AIR-1',
    transcript: 'Downtown corridor clear at 800 ft, traffic light around Meridian Spire.',
  },
  scanner_tac_2: {
    url: './audio/scanner_tac_2.mp3',
    callsign: 'COASTAL TWR',
    transcript: 'Winds 090 at 6 knots, altimeter 29.92, visibility unrestricted.',
  },
  scanner_tac_3: {
    url: './audio/scanner_tac_3.mp3',
    callsign: 'DISPATCH',
    transcript: 'Unit 12, pursuit southbound on Coastal Skyway; air support over Harbor Depot.',
  },
  scanner_tac_4: {
    url: './audio/scanner_tac_4.mp3',
    callsign: 'SIERRA RADAR',
    transcript: 'Western highlands clear; Snow Peak summit pad open for vertical arrivals.',
  },
  scanner_tac_5: {
    url: './audio/scanner_tac_5.mp3',
    callsign: 'CENTRAL',
    transcript: 'Adam 4, 10-4, Waterfront Quarter code 4, all landing zones green.',
  },
  scanner_tac_6: {
    url: './audio/scanner_tac_6.mp3',
    callsign: 'VANGUARD DECK',
    transcript: 'USS Vanguard Flight Deck pad clear on heading 270° — welcome aboard.',
  },
  scanner_tac_7: {
    url: './audio/scanner_tac_7.mp3',
    callsign: 'PACIFICA TWR',
    transcript: 'Runway 27 active; VTOL craft cleared direct to West Airfield pad.',
  },
  scanner_tac_8: {
    url: './audio/scanner_tac_8.mp3',
    callsign: 'HARBOR-7',
    transcript: 'Pleasure boats clear of Solstice Marina pier; Azure Bay lane open.',
  },
  scanner_tac_9: {
    url: './audio/scanner_tac_9.mp3',
    callsign: 'DAM CONTROL',
    transcript: 'Spillway gates steady; Red-Rock Canyon ridge pad open for visual approach.',
  },
  scanner_tac_10: {
    url: './audio/scanner_tac_10.mp3',
    callsign: 'EAGLE-2',
    transcript: 'Over Bay Bridge monitoring Emerald Key ferry traffic at 400 ft.',
  },
  scanner_tac_11: {
    url: './audio/scanner_tac_11.mp3',
    callsign: 'LINCOLN-9',
    transcript: '10-8 clearing Helios Tech Peninsula; skyway traffic moving smoothly.',
  },
  scanner_tac_12: {
    url: './audio/scanner_tac_12.mp3',
    callsign: 'EAST OCEAN ATC',
    transcript: 'Wind farm nominal; USS Vanguard deck beacon active 1.3 km east.',
  },
};

export const RADIO_STATIONS: RadioStationInfo[] = [
  {
    id: 'vice_pulse',
    frequency: '104.5 FM',
    name: 'VICE PULSE',
    vibe: 'Upbeat',
    tagline: 'Miami Synth-Pop & Nu-Disco Funk',
    bpm: 124,
    accentHex: '#F59E0B',
    tracks: [
      {title: 'Neon Causeway', artist: 'Solstice Drive'},
      {title: 'Palm Boulevard 2088', artist: 'Mirage Club'},
      {title: 'Midnight Marina Run', artist: 'Kairo & The Keys'},
    ],
  },
  {
    id: 'coastline_drift',
    frequency: '98.2 FM',
    name: 'COASTLINE DRIFT',
    vibe: 'Cruising',
    tagline: 'Golden-Hour Chillwave & Dream Funk',
    bpm: 96,
    accentHex: '#38BDF8',
    tracks: [
      {title: 'Pacific Gold', artist: 'Aurelia Waves'},
      {title: 'Low Tide Telemetry', artist: 'Velvet Horizon'},
      {title: 'Glass Harbor', artist: 'Sora & Vance'},
    ],
  },
  {
    id: 'aurelia_noir',
    frequency: '91.7 FM',
    name: 'AURELIA NOIR',
    vibe: 'Elegant',
    tagline: 'Penthouse Neo-Soul & Skyline Jazz',
    bpm: 82,
    accentHex: '#E2E8F0',
    tracks: [
      {title: 'Suite at 1,200 Feet', artist: 'Nocturne Quartet'},
      {title: 'Champagne Altimeter', artist: 'Claire Delacroix'},
      {title: 'Obsidian Bay', artist: 'The Meridian Ensemble'},
    ],
  },
  {
    id: 'iron_horizon',
    frequency: '107.9 FM',
    name: 'IRON HORIZON',
    vibe: 'Rock',
    tagline: 'Driving Classic & Arena Rock',
    bpm: 128,
    accentHex: '#EF4444',
    tracks: [
      {title: 'Afterburner Anthem', artist: 'Redline Riot'},
      {title: 'Steel Overpass', artist: 'The Sierra Volts'},
      {title: 'Chrome Highway', artist: 'Breaker Seven'},
    ],
  },
  {
    id: 'metro_bass',
    frequency: '95.3 FM',
    name: 'METRO BASS',
    vibe: 'Hip-Hop',
    tagline: 'West Coast Rap & 808 Skyline Beats',
    bpm: 92,
    accentHex: '#A855F7',
    tracks: [
      {title: 'Penthouse 808', artist: 'DJ Caldera'},
      {title: 'Bay Bridge Bounce', artist: 'Westport Syndicate'},
      {title: 'Helipad Royalty', artist: 'Kilo & The Sub'},
    ],
  },
  {
    id: 'canyon_gold',
    frequency: '101.1 FM',
    name: 'CANYON GOLD',
    vibe: 'Country',
    tagline: 'Coastal Highway Country Rock',
    bpm: 108,
    accentHex: '#D97706',
    tracks: [
      {title: 'Red-Rock Tailwind', artist: 'Dusty Ridge Band'},
      {title: 'Copper Sunset Run', artist: 'Colt Mercer'},
      {title: 'High Sierra Steel', artist: 'Waylon & The Pines'},
    ],
  },
  {
    id: 'talk_radio',
    frequency: '89.9 FM',
    name: 'AURELIA TALK',
    vibe: 'Talk Show',
    tagline: 'Drive-Time Stories with Dale & Margo',
    bpm: 90,
    accentHex: '#10B981',
    tracks: [
      {title: "Eric Lindberry's Horseback Dogfood Run", artist: 'Dale & Margo · 89.9 FM Talk'},
      {title: "Eric's Hellcat Dodge Dakota Sleeper", artist: 'Dale & Margo · 89.9 FM Talk'},
      {title: "Eric vs. Franklin: Bay Jetski Showdown", artist: 'Dale & Margo · 89.9 FM Talk'},
      {title: "Eric & Franklin's Turbo Backyard BBQ", artist: 'Dale & Margo · 89.9 FM Talk'},
      {title: "Eric & Franklin's Giant Kite Liftoff", artist: 'Dale & Margo · 89.9 FM Talk'},
    ],
  },
];

export const RADIO_ORDER: RadioStationId[] = [
  'vice_pulse',
  'coastline_drift',
  'aurelia_noir',
  'iron_horizon',
  'metro_bass',
  'canyon_gold',
  'talk_radio',
  'off',
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

type MusicStationId = Exclude<RadioStationId, 'off' | 'talk_radio'>;

const STATION_AUDIO_URLS: Record<MusicStationId, string> = {
  vice_pulse: './audio/radio_vice_pulse.mp3',
  coastline_drift: './audio/radio_coastline_drift.mp3',
  aurelia_noir: './audio/radio_aurelia_noir.mp3',
  iron_horizon: './audio/radio_iron_horizon.mp3',
  metro_bass: './audio/radio_metro_bass.mp3',
  canyon_gold: './audio/radio_canyon_gold.mp3',
};

const TALK_SHOW_SEGMENTS = [
  {
    id: 'talk_eric_dogfood',
    url: './audio/talk_eric_dogfood.mp3',
    title: "Eric Lindberry's Horseback Dogfood Run",
    artist: 'Dale & Margo · 89.9 FM Talk',
  },
  {
    id: 'talk_eric_dakota',
    url: './audio/talk_eric_dakota.mp3',
    title: "Eric's Hellcat Dodge Dakota Sleeper",
    artist: 'Dale & Margo · 89.9 FM Talk',
  },
  {
    id: 'talk_eric_franklin_jetski',
    url: './audio/talk_eric_franklin_jetski.mp3',
    title: "Eric vs. Franklin: Bay Jetski Showdown",
    artist: 'Dale & Margo · 89.9 FM Talk',
  },
  {
    id: 'talk_eric_franklin_bbq',
    url: './audio/talk_eric_franklin_bbq.mp3',
    title: "Eric & Franklin's Turbo Backyard BBQ",
    artist: 'Dale & Margo · 89.9 FM Talk',
  },
  {
    id: 'talk_eric_franklin_kites',
    url: './audio/talk_eric_franklin_kites.mp3',
    title: "Eric & Franklin's Giant Kite Liftoff",
    artist: 'Dale & Margo · 89.9 FM Talk',
  },
] as const;

/**
 * Studio FM Radio + Military TAC-SCANNER Engine for SKYLINE ZERO.
 * Plays bundled offline Gemini Lyria studio MP3 tracks for 6 FM stations,
 * and switches automatically to encrypted VHF Police & Air-Patrol scanner
 * chatter (no commercial music) when piloting the classified military VTOL.
 */
export class RadioEngine {
  private ctx: AudioContext | null = null;
  private outputGain: GainNode | null = null;
  private dryBus: BiquadFilterNode | null = null;
  private echoSend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Real studio MP3 buffers generated via Gemini Lyria CLI (bundled offline in /public/audio)
  private stationBuffers = new Map<MusicStationId, AudioBuffer>();
  private loadingStations = new Set<MusicStationId>();
  private failedStations = new Set<MusicStationId>();
  private activeSampleSource: AudioBufferSourceNode | null = null;
  private activeSampleGain: GainNode | null = null;
  private activeSampleStation: MusicStationId | null = null;
  private activeSampleStartTime = 0;
  private stationOffsets = new Map<MusicStationId, number>();

  // 89.9 FM AURELIA TALK show buffers & sequential broadcast state
  private talkBuffers = new Map<string, AudioBuffer>();
  private loadingTalkSegments = new Set<string>();
  private activeTalkSource: AudioBufferSourceNode | null = null;
  private activeTalkGain: GainNode | null = null;
  private talkTimerId: number | null = null;
  private talkSegmentIndex = 0;

  // Military TAC-SCANNER state & offline Gemini TTS VHF dispatch buffers
  private scannerOnlyMode = false;
  private scannerChannel: ScannerChannelId = 'metro_tac';
  private scannerBuffers = new Map<string, AudioBuffer>();
  private loadingScannerClips = new Set<string>();
  private activeScannerSource: AudioBufferSourceNode | null = null;
  private scannerTimerId: number | null = null;
  private scannerShuffleQueues = new Map<string, string[]>();
  private lastScannerClipId: string | null = null;
  private scannerActiveCallsign = 'STANDBY';
  private scannerActiveTranscript = 'Monitoring encrypted VHF tactical band...';
  private scannerTransmitting = false;

  private station: RadioStationId = 'vice_pulse';
  private volume = 0.72;
  private muted = false;
  private playing = false;

  private stepIndex = 0;
  private trackIndex = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;

  public attach(ctx: AudioContext, masterGain: GainNode): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    const out = ctx.createGain();
    out.gain.value = this.getTargetOutputGain();
    out.connect(masterGain);
    this.outputGain = out;

    // Warm studio lowpass bus to keep synths glossy and crackle-free on mobile speakers
    const warmBus = ctx.createBiquadFilter();
    warmBus.type = 'lowpass';
    warmBus.frequency.value = 8800;
    warmBus.Q.value = 0.5;
    warmBus.connect(out);
    this.dryBus = warmBus;

    // Lush rhythmic delay/echo bus for fallback synth pads, Rhodes, arps & leads
    const send = ctx.createGain();
    send.gain.value = 0.3;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.32;
    const fbFilter = ctx.createBiquadFilter();
    fbFilter.type = 'lowpass';
    fbFilter.frequency.value = 2200;
    const fbGain = ctx.createGain();
    fbGain.gain.value = 0.34;

    send.connect(delay);
    delay.connect(fbFilter);
    fbFilter.connect(fbGain);
    fbGain.connect(delay);
    fbFilter.connect(warmBus);

    this.echoSend = send;
    this.delayNode = delay;

    // Softened percussion noise buffer for fallback synth
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      prev = prev * 0.35 + w * 0.65;
      ch[i] = prev * 0.85;
    }
    this.noiseBuffer = buf;

    this.updateDelayForStation();
    this.preloadAllStations();
    this.preloadTalkShowSegments();
    this.preloadScannerClips();

    if (this.playing) {
      if (this.scannerOnlyMode) {
        if (this.scannerChannel !== 'off') this.startScannerLoop(1100);
      } else if (this.station !== 'off') {
        this.startActivePlayback();
      }
    }
  }

  private preloadAllStations(): void {
    (
      [
        'vice_pulse',
        'coastline_drift',
        'aurelia_noir',
        'iron_horizon',
        'metro_bass',
        'canyon_gold',
      ] as const
    ).forEach((id) => {
      void this.loadStationBuffer(id);
    });
  }

  private preloadTalkShowSegments(): void {
    TALK_SHOW_SEGMENTS.forEach((seg) => {
      void this.loadTalkSegmentBuffer(seg.id);
    });
  }

  private async loadTalkSegmentBuffer(segId: string): Promise<void> {
    if (!this.ctx || this.talkBuffers.has(segId) || this.loadingTalkSegments.has(segId)) {
      return;
    }
    const seg = TALK_SHOW_SEGMENTS.find((s) => s.id === segId);
    if (!seg) return;
    this.loadingTalkSegments.add(segId);
    try {
      const res = await fetch(seg.url);
      if (!res.ok) return;
      const raw = await res.arrayBuffer();
      if (!this.ctx || raw.byteLength < 1024) return;
      const decoded = await this.ctx.decodeAudioData(raw.slice(0));
      this.talkBuffers.set(segId, decoded);

      // If currently tuned to talk_radio and waiting on this segment, kick off playback right away
      if (
        !this.scannerOnlyMode &&
        this.playing &&
        this.station === 'talk_radio' &&
        !this.activeTalkSource &&
        TALK_SHOW_SEGMENTS[this.talkSegmentIndex % TALK_SHOW_SEGMENTS.length].id === segId
      ) {
        this.playCurrentTalkSegment();
      }
    } catch {
      // ignore load failure
    } finally {
      this.loadingTalkSegments.delete(segId);
    }
  }

  private preloadScannerClips(): void {
    Object.keys(SCANNER_CLIPS).forEach((clipId) => {
      void this.loadScannerBuffer(clipId);
    });
  }

  private async loadScannerBuffer(clipId: string): Promise<void> {
    if (!this.ctx || this.scannerBuffers.has(clipId) || this.loadingScannerClips.has(clipId)) {
      return;
    }
    const meta = SCANNER_CLIPS[clipId];
    if (!meta) return;
    this.loadingScannerClips.add(clipId);
    try {
      const res = await fetch(meta.url);
      if (!res.ok) return;
      const raw = await res.arrayBuffer();
      if (!this.ctx || raw.byteLength < 1024) return;
      const decoded = await this.ctx.decodeAudioData(raw.slice(0));
      this.scannerBuffers.set(clipId, decoded);
    } catch {
      // Procedural VHF squelch fallback remains active
    } finally {
      this.loadingScannerClips.delete(clipId);
    }
  }

  private async loadStationBuffer(id: MusicStationId): Promise<void> {
    if (!this.ctx || this.stationBuffers.has(id) || this.loadingStations.has(id) || this.failedStations.has(id)) {
      return;
    }
    this.loadingStations.add(id);
    try {
      const res = await fetch(STATION_AUDIO_URLS[id]);
      if (!res.ok) {
        this.failedStations.add(id);
        return;
      }
      const raw = await res.arrayBuffer();
      if (!this.ctx || raw.byteLength < 2048) {
        this.failedStations.add(id);
        return;
      }
      const decoded = await this.ctx.decodeAudioData(raw.slice(0));
      this.stationBuffers.set(id, decoded);

      // If this station is currently selected and playing (and NOT in military scanner mode), switch smoothly
      if (
        !this.scannerOnlyMode &&
        this.playing &&
        this.station === id &&
        this.activeSampleStation !== id
      ) {
        this.startActivePlayback();
      }
    } catch {
      this.failedStations.add(id);
    } finally {
      this.loadingStations.delete(id);
    }
  }

  private getTargetOutputGain(): number {
    if (this.muted || !this.playing) return 0;
    if (this.scannerOnlyMode) {
      return this.scannerChannel === 'off' ? 0 : Math.max(0.32, this.volume * 0.92);
    }
    if (this.station === 'off') return 0;
    if (this.station === 'talk_radio') {
      return Math.max(0.36, this.volume * 0.94);
    }
    return this.volume * 0.72;
  }

  private syncOutputGain(): void {
    if (!this.ctx || !this.outputGain) return;
    this.outputGain.gain.setTargetAtTime(
      this.getTargetOutputGain(),
      this.ctx.currentTime + 0.008,
      0.04,
    );
  }

  private updateDelayForStation(): void {
    if (!this.ctx || !this.delayNode) return;
    const info = RADIO_STATIONS.find((s) => s.id === this.station);
    const bpm = info?.bpm ?? 100;
    const dottedEighth = (60 / bpm) * 0.75;
    this.delayNode.delayTime.setTargetAtTime(dottedEighth, this.ctx.currentTime, 0.05);
  }

  public setVolumes(radioVol: number, _masterVol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, radioVol));
    this.muted = muted;
    this.syncOutputGain();
  }

  public setScannerOnlyMode(enabled: boolean): void {
    if (this.scannerOnlyMode === enabled) return;
    this.scannerOnlyMode = enabled;
    this.stopAllPlayback();
    this.syncOutputGain();
    if (this.playing && this.ctx) {
      if (enabled) {
        if (this.scannerChannel !== 'off') this.startScannerLoop(1200);
      } else if (this.station !== 'off') {
        this.startActivePlayback();
      }
    }
  }

  public isScannerOnlyMode(): boolean {
    return this.scannerOnlyMode;
  }

  public setScannerChannel(ch: ScannerChannelId, withCue = true): void {
    this.scannerChannel = ch;
    this.stopScannerLoop();
    this.syncOutputGain();
    if (ch === 'off') {
      this.scannerTransmitting = false;
      this.scannerActiveCallsign = 'SQUELCHED';
      this.scannerActiveTranscript = 'TAC-SCANNER offline';
      return;
    }
    const info = SCANNER_CHANNELS.find((c) => c.id === ch) ?? SCANNER_CHANNELS[0];
    this.scannerActiveCallsign = info.name;
    this.scannerActiveTranscript = `Locked ${info.frequency} · ${info.agency}`;
    if (this.scannerOnlyMode && this.playing && this.ctx) {
      if (withCue) this.playVhfSquelch(true);
      this.startScannerLoop(850);
    }
  }

  public cycleScannerChannel(): ScannerChannelId {
    const next =
      SCANNER_ORDER[(SCANNER_ORDER.indexOf(this.scannerChannel) + 1) % SCANNER_ORDER.length];
    this.setScannerChannel(next, true);
    return next;
  }

  public getScannerChannel(): ScannerChannelId {
    return this.scannerChannel;
  }

  public getScannerStatus(): {
    channel: ScannerChannelInfo | null;
    channelId: ScannerChannelId;
    callsign: string;
    transcript: string;
    isTransmitting: boolean;
  } {
    const info =
      this.scannerChannel === 'off'
        ? null
        : (SCANNER_CHANNELS.find((c) => c.id === this.scannerChannel) ?? SCANNER_CHANNELS[0]);
    return {
      channel: info,
      channelId: this.scannerChannel,
      callsign: this.scannerActiveCallsign,
      transcript: this.scannerActiveTranscript,
      isTransmitting: this.scannerTransmitting,
    };
  }

  private playVhfSquelch(opening: boolean): void {
    if (!this.ctx || !this.outputGain || this.muted) return;
    const now = this.ctx.currentTime + 0.006;

    // Crisp VHF bandpass squelch burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = opening ? 1650 : 1950;
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(opening ? 0.12 : 0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (opening ? 0.08 : 0.11));
      src.connect(bp);
      bp.connect(g);
      g.connect(this.outputGain);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(now);
      src.stop(now + 0.13);
    }

    // Authentic aviation/police roger tone chirp
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 1320 : 980, now + 0.02);
    if (!opening) {
      osc.frequency.setValueAtTime(1180, now + 0.065);
    }
    og.gain.setValueAtTime(0.0001, now + 0.02);
    og.gain.linearRampToValueAtTime(0.045, now + 0.028);
    og.gain.exponentialRampToValueAtTime(0.0001, now + (opening ? 0.075 : 0.11));
    osc.connect(og);
    og.connect(this.outputGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        og.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now + 0.02);
    osc.stop(now + 0.13);
  }

  private startScannerLoop(initialDelayMs = 1400): void {
    this.stopScannerLoop();
    if (!this.scannerOnlyMode || !this.playing || this.scannerChannel === 'off') return;
    this.scannerTimerId = window.setTimeout(() => this.triggerScannerTransmission(), initialDelayMs);
  }

  private stopScannerLoop(): void {
    if (this.scannerTimerId !== null) {
      window.clearTimeout(this.scannerTimerId);
      this.scannerTimerId = null;
    }
    if (this.activeScannerSource) {
      try {
        this.activeScannerSource.stop();
        this.activeScannerSource.disconnect();
      } catch {
        // ignore
      }
      this.activeScannerSource = null;
    }
    this.scannerTransmitting = false;
  }

  private pickNextRandomScannerClip(chInfo: ScannerChannelInfo): string {
    let queue = this.scannerShuffleQueues.get(chInfo.id);
    if (!queue || queue.length === 0) {
      // Fisher-Yates shuffle across the channel's clip pool so chatter is fresh and non-repetitive
      queue = [...chInfo.clipIds];
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = queue[i];
        queue[i] = queue[j];
        queue[j] = tmp;
      }
      // Guarantee we never repeat the exact previous transmission back-to-back
      if (queue.length > 1 && queue[0] === this.lastScannerClipId) {
        const swapIdx = 1 + Math.floor(Math.random() * (queue.length - 1));
        const tmp = queue[0];
        queue[0] = queue[swapIdx];
        queue[swapIdx] = tmp;
      }
      this.scannerShuffleQueues.set(chInfo.id, queue);
    }
    const nextId = queue.shift()!;
    this.lastScannerClipId = nextId;
    return nextId;
  }

  private triggerScannerTransmission(): void {
    this.scannerTimerId = null;
    if (!this.scannerOnlyMode || !this.playing || this.scannerChannel === 'off' || !this.ctx || !this.outputGain) {
      return;
    }

    const chInfo = SCANNER_CHANNELS.find((c) => c.id === this.scannerChannel) ?? SCANNER_CHANNELS[0];
    const clipId = this.pickNextRandomScannerClip(chInfo);
    const meta = SCANNER_CLIPS[clipId];
    const buf = this.scannerBuffers.get(clipId);

    this.scannerActiveCallsign = meta?.callsign ?? chInfo.name;
    this.scannerActiveTranscript = meta?.transcript ?? 'Tactical frequency active...';
    this.scannerTransmitting = true;
    this.playVhfSquelch(true);

    if (buf) {
      const now = this.ctx.currentTime + 0.085;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1.05, now);

      src.connect(gain);
      gain.connect(this.outputGain);
      src.onended = () => {
        try {
          src.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
        if (this.activeScannerSource === src) {
          this.activeScannerSource = null;
        }
        this.scannerTransmitting = false;
        if (this.scannerOnlyMode && this.playing && this.scannerChannel !== 'off') {
          this.playVhfSquelch(false);
          const nextWaitMs = 4200 + Math.floor(Math.random() * 4600);
          this.scannerTimerId = window.setTimeout(() => this.triggerScannerTransmission(), nextWaitMs);
        }
      };
      this.activeScannerSource = src;
      src.start(now);
    } else {
      // Trigger lazy load and wait briefly before next randomized clip
      void this.loadScannerBuffer(clipId);
      const fallbackMs = 1400;
      this.scannerTimerId = window.setTimeout(() => {
        this.scannerTransmitting = false;
        if (this.scannerOnlyMode && this.playing && this.scannerChannel !== 'off') {
          this.playVhfSquelch(false);
          this.scannerTimerId = window.setTimeout(() => this.triggerScannerTransmission(), 3800);
        }
      }, fallbackMs);
    }
  }

  public setStation(station: RadioStationId, withCue = true): void {
    const changed = this.station !== station;
    this.station = station;
    if (this.scannerOnlyMode) {
      // Commercial FM radio is disabled on the classified military VTOL
      this.stopSamplePlayback();
      this.stopTalkShowPlayback();
      this.stopScheduler();
      return;
    }
    if (changed) {
      this.stepIndex = 0;
      if (station === 'talk_radio') {
        this.talkSegmentIndex = 0;
        this.trackIndex = 0;
      } else {
        this.trackIndex = Math.floor(Math.random() * 3);
      }
      this.updateDelayForStation();
      if (withCue && this.playing && this.ctx && station !== 'off') {
        this.playStationTuneSweep(true);
      }
    }
    this.syncOutputGain();
    if (station === 'off') {
      this.stopAllPlayback();
    } else if (this.playing && this.ctx) {
      this.startActivePlayback();
    }
  }

  public setPlaying(active: boolean): void {
    this.playing = active;
    this.syncOutputGain();
    if (!active) {
      this.stopAllPlayback();
      return;
    }
    if (!this.ctx) return;
    if (this.scannerOnlyMode) {
      this.stopSamplePlayback();
      this.stopTalkShowPlayback();
      this.stopScheduler();
      if (this.scannerChannel !== 'off') {
        this.startScannerLoop(1200);
      }
    } else if (this.station !== 'off') {
      this.stopScannerLoop();
      this.startActivePlayback();
    }
  }

  public getStation(): RadioStationId {
    return this.station;
  }

  public getNowPlaying(): {
    station: RadioStationInfo | null;
    trackTitle: string;
    artist: string;
  } {
    if (this.scannerOnlyMode) {
      const st = this.getScannerStatus();
      return {
        station: null,
        trackTitle: st.channel ? `${st.channel.name} · ${st.channel.frequency}` : 'TAC-SCANNER OFF',
        artist: st.transcript,
      };
    }
    if (this.station === 'off') {
      return {station: null, trackTitle: 'Radio Off', artist: 'Tap to tune FM'};
    }
    const info = RADIO_STATIONS.find((s) => s.id === this.station) ?? RADIO_STATIONS[0];
    const track = info.tracks[this.trackIndex % info.tracks.length];
    return {station: info, trackTitle: track.title, artist: track.artist};
  }

  /** Clean futuristic FM lock tone when changing stations */
  private playStationTuneSweep(turningOn: boolean): void {
    if (!this.ctx || !this.dryBus || this.muted) return;
    const now = this.ctx.currentTime + 0.008;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(turningOn ? 440 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 880 : 300, now + 0.08);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.onended = () => {
      try {
        osc.disconnect();
        g.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Warm 3-note FM talk-radio studio bumper chime between story segments */
  private playTalkShowBumper(): void {
    if (!this.ctx || !this.dryBus || this.muted) return;
    const now = this.ctx.currentTime + 0.02;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 warm broadcast stinger
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.dryBus) return;
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.dryBus);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  private startTalkShowPlayback(): void {
    this.stopScheduler();
    this.stopSamplePlayback();
    if (this.activeTalkSource || this.talkTimerId !== null) {
      return;
    }
    this.playTalkShowBumper();
    this.talkTimerId = window.setTimeout(() => {
      this.talkTimerId = null;
      this.playCurrentTalkSegment();
    }, 450);
  }

  private playCurrentTalkSegment(): void {
    if (
      !this.ctx ||
      !this.outputGain ||
      !this.playing ||
      this.scannerOnlyMode ||
      this.station !== 'talk_radio'
    ) {
      return;
    }
    if (this.activeTalkSource) return;

    const segIdx = this.talkSegmentIndex % TALK_SHOW_SEGMENTS.length;
    const seg = TALK_SHOW_SEGMENTS[segIdx];
    this.trackIndex = segIdx;

    const buf = this.talkBuffers.get(seg.id);
    if (!buf) {
      void this.loadTalkSegmentBuffer(seg.id);
      return;
    }

    const now = this.ctx.currentTime + 0.02;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.12, now + 0.08);

    src.connect(gain);
    gain.connect(this.outputGain);

    src.onended = () => {
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
      if (this.activeTalkSource === src) {
        this.activeTalkSource = null;
        this.activeTalkGain = null;
      }
      if (this.playing && !this.scannerOnlyMode && this.station === 'talk_radio') {
        this.talkSegmentIndex = (this.talkSegmentIndex + 1) % TALK_SHOW_SEGMENTS.length;
        this.trackIndex = this.talkSegmentIndex;
        const pauseMs = this.talkSegmentIndex === 0 ? 3200 : 1800;
        this.talkTimerId = window.setTimeout(() => {
          this.talkTimerId = null;
          if (!this.playing || this.scannerOnlyMode || this.station !== 'talk_radio') return;
          this.playTalkShowBumper();
          this.talkTimerId = window.setTimeout(() => {
            this.talkTimerId = null;
            this.playCurrentTalkSegment();
          }, 520);
        }, pauseMs);
      }
    };

    this.activeTalkSource = src;
    this.activeTalkGain = gain;
    src.start(now);
  }

  private stopTalkShowPlayback(): void {
    if (this.talkTimerId !== null) {
      window.clearTimeout(this.talkTimerId);
      this.talkTimerId = null;
    }
    if (!this.activeTalkSource || !this.ctx) {
      this.activeTalkSource = null;
      this.activeTalkGain = null;
      return;
    }
    const src = this.activeTalkSource;
    const gain = this.activeTalkGain;
    this.activeTalkSource = null;
    this.activeTalkGain = null;
    try {
      const now = this.ctx.currentTime;
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      }
      src.onended = () => {
        try {
          src.disconnect();
          gain?.disconnect();
        } catch {
          // ignore
        }
      };
      src.stop(now + 0.1);
    } catch {
      try {
        src.disconnect();
        gain?.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private startActivePlayback(): void {
    if (!this.ctx || !this.outputGain || this.station === 'off') return;
    const st = this.station;

    if (st === 'talk_radio') {
      this.startTalkShowPlayback();
      return;
    }

    this.stopTalkShowPlayback();
    const studioBuf = this.stationBuffers.get(st);

    if (studioBuf) {
      // Stop procedural fallback scheduler and play real studio MP3 track
      this.stopScheduler();
      if (this.activeSampleStation === st && this.activeSampleSource) {
        return;
      }
      this.stopSamplePlayback();

      const now = this.ctx.currentTime + 0.012;
      const src = this.ctx.createBufferSource();
      src.buffer = studioBuf;
      src.loop = true;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.92, now + 0.18);

      src.connect(gain);
      gain.connect(this.outputGain);

      const savedOffset = (this.stationOffsets.get(st) ?? 0) % Math.max(0.1, studioBuf.duration);
      src.start(now, savedOffset);

      this.activeSampleSource = src;
      this.activeSampleGain = gain;
      this.activeSampleStation = st;
      this.activeSampleStartTime = now - savedOffset;
      return;
    }

    // Trigger load if not yet started, and fall back seamlessly to procedural synth if needed
    void this.loadStationBuffer(st);
    this.stopSamplePlayback();
    if (this.failedStations.has(st)) {
      this.startScheduler();
    } else {
      // Give local offline fetch 350ms before falling back so we never double-play
      window.setTimeout(() => {
        if (this.playing && this.station === st && !this.stationBuffers.has(st)) {
          this.startScheduler();
        }
      }, 350);
    }
  }

  private stopSamplePlayback(): void {
    if (!this.activeSampleSource || !this.ctx) {
      this.activeSampleSource = null;
      this.activeSampleGain = null;
      this.activeSampleStation = null;
      return;
    }

    const src = this.activeSampleSource;
    const gain = this.activeSampleGain;
    const st = this.activeSampleStation;
    const buf = st ? this.stationBuffers.get(st) : undefined;
    if (st && buf) {
      const elapsed = Math.max(0, this.ctx.currentTime - this.activeSampleStartTime);
      this.stationOffsets.set(st, elapsed % Math.max(0.1, buf.duration));
    }

    this.activeSampleSource = null;
    this.activeSampleGain = null;
    this.activeSampleStation = null;

    try {
      const now = this.ctx.currentTime;
      if (gain) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
      }
      src.onended = () => {
        try {
          src.disconnect();
          gain?.disconnect();
        } catch {
          // ignore
        }
      };
      src.stop(now + 0.14);
    } catch {
      try {
        src.disconnect();
        gain?.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private stopAllPlayback(): void {
    this.stopScheduler();
    this.stopSamplePlayback();
    this.stopTalkShowPlayback();
    this.stopScannerLoop();
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || !this.ctx || this.scannerOnlyMode) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.schedulerId = window.setInterval(() => this.scheduleAhead(), 45);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead(): void {
    if (
      !this.ctx ||
      !this.playing ||
      this.scannerOnlyMode ||
      this.station === 'off' ||
      this.station === 'talk_radio' ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    const info = RADIO_STATIONS.find((s) => s.id === this.station);
    if (!info) return;

    const now = this.ctx.currentTime;
    // Catch-up guard: if a frame hiccup or screen switch paused scheduling, resync cleanly
    // instead of firing a loud machine-gun burst of stacked notes!
    if (this.nextNoteTime < now - 0.06) {
      this.nextNoteTime = now + 0.06;
    }

    const sixteenthSec = 60 / info.bpm / 4;
    const lookahead = 0.2;
    let scheduledThisTick = 0;

    while (this.nextNoteTime < now + lookahead && scheduledThisTick < 4) {
      // Subtle human swing on off-16ths for richer groove
      const isOffStep = this.stepIndex % 2 === 1;
      const swingAmt =
        this.station === 'aurelia_noir'
          ? 0.14
          : this.station === 'metro_bass' || this.station === 'canyon_gold'
            ? 0.1
            : this.station === 'coastline_drift'
              ? 0.08
              : 0.04;
      const noteTime = Math.max(now + 0.01, this.nextNoteTime + (isOffStep ? sixteenthSec * swingAmt : 0));

      this.triggerStep(this.station, this.stepIndex, noteTime, sixteenthSec);
      this.nextNoteTime += sixteenthSec;
      this.stepIndex++;
      scheduledThisTick++;

      // Rotate fictional song title every 256 steps (16 bars)
      if (this.stepIndex % 256 === 0) {
        this.trackIndex = (this.trackIndex + 1) % info.tracks.length;
      }
    }
  }

  private triggerStep(
    station: Exclude<RadioStationId, 'off'>,
    step: number,
    time: number,
    stepSec: number,
  ): void {
    const s64 = step % 64;
    const bar = Math.floor(s64 / 16); // 0..3
    const pos = s64 % 16; // 0..15
    const sectionB = Math.floor(step / 64) % 2 === 1; // A/B musical variation every 4 bars!

    if (station === 'vice_pulse') {
      this.stepVicePulse(bar, pos, sectionB, time, stepSec);
    } else if (station === 'coastline_drift') {
      this.stepCoastlineDrift(bar, pos, sectionB, time, stepSec);
    } else if (station === 'iron_horizon') {
      this.stepIronHorizon(bar, pos, sectionB, time, stepSec);
    } else if (station === 'metro_bass') {
      this.stepMetroBass(bar, pos, sectionB, time, stepSec);
    } else if (station === 'canyon_gold') {
      this.stepCanyonGold(bar, pos, sectionB, time, stepSec);
    } else {
      this.stepAureliaNoir(bar, pos, sectionB, time, stepSec);
    }
  }

  /* ============================================================================
   * FALLBACK PATTERNS FOR NEW STATIONS (Rock / Hip-Hop / Country)
   * ============================================================================ */
  private stepIronHorizon(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    if (pos === 0 || pos === 6 || pos === 8 || (bar === 3 && pos === 14)) {
      this.playKick(t, 0.4, 138, 46);
    }
    if (pos === 4 || pos === 12) {
      this.playSnareClap(t, 0.25);
    }
    if (pos % 2 === 0) {
      this.playHiHat(t, pos % 4 === 0 ? 0.065 : 0.04, 0.065);
    }
    const roots = [40, 43, 45, 38]; // E2, G2, A2, D2
    const r = roots[bar];
    if (pos % 2 === 0) {
      this.playFunkBass(t, r, stepSec * 1.4, 0.24);
    }
    if (pos === 0 || pos === 6 || pos === 10) {
      this.playJunoChord(t, [r + 12, r + 19, r + 24], stepSec * 3.2, 0.11);
    }
    if (sectionB && (pos === 2 || pos === 8 || pos === 12)) {
      this.playLeadSynth(t, r + 24 + (pos === 8 ? 3 : 0), stepSec * 2.2, 0.095, true);
    }
  }

  private stepMetroBass(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    if (pos === 0 || pos === 7 || pos === 10) {
      this.playKick(t, 0.44, 110, 36);
    }
    if (pos === 4 || pos === 12) {
      this.playSnareClap(t, 0.22);
    }
    if (pos % 2 === 0 || (bar % 2 === 1 && pos >= 12)) {
      this.playHiHat(t, pos % 2 === 0 ? 0.05 : 0.035, 0.025);
    }
    const roots = [36, 36, 39, 34]; // C2, C2, Eb2, Bb1
    const r = roots[bar];
    if (pos === 0 || pos === 10) {
      this.playWarmSubBass(t, r, stepSec * 5.5, 0.34);
    }
    if (pos === 0 || (sectionB && pos === 8)) {
      this.playRhodesChord(t, [r + 24, r + 27, r + 31], stepSec * 5.0, 0.1);
    }
    if (pos === 2 || pos === 6 || pos === 14) {
      this.playPluckArp(t, r + 36 + (pos === 6 ? 3 : 0), stepSec * 1.8, 0.06);
    }
  }

  private stepCanyonGold(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    if (pos === 0 || pos === 8) {
      this.playKick(t, 0.32, 120, 46);
    }
    if (pos === 4 || pos === 12) {
      this.playRimSnare(t, 0.16);
    }
    if (pos % 2 === 0) {
      this.playHiHat(t, 0.04, 0.045);
    }
    const roots = [43, 38, 40, 36]; // G2, D2, E2, C2
    const r = roots[bar];
    if (pos === 0 || pos === 8) {
      this.playUprightBass(t, pos === 0 ? r : r + 7, stepSec * 4.5, 0.28);
    }
    if (pos === 0 || pos === 6 || pos === 10) {
      this.playRhodesChord(t, [r + 12, r + 16, r + 19, r + 24], stepSec * 3.8, 0.11);
    }
    if (sectionB && (pos === 2 || pos === 6 || pos === 10 || pos === 14)) {
      this.playPluckArp(t, r + 24 + (pos === 6 ? 4 : pos === 10 ? 7 : 0), stepSec * 2.0, 0.075);
    }
  }

  /* ============================================================================
   * 104.5 FM VICE PULSE — Upbeat Miami Synth-Pop & Nu-Disco Funk (124 BPM)
   * Progression: Am9 -> Fmaj7 -> Dm9 -> Em7 (4 bars, A/B chorus lift)
   * ============================================================================ */
  private stepVicePulse(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    // 1. Punchy 4-on-the-floor disco/house kick + syncopated ghost kick
    if (pos % 4 === 0 || (bar === 3 && pos === 14)) {
      this.playKick(t, pos % 4 === 0 ? 0.42 : 0.24, 150, 44);
    }
    // 2. Crisp layered clap + snare on 2 and 4
    if (pos === 4 || pos === 12) {
      this.playSnareClap(t, 0.22);
    }
    // 3. Clean disco hi-hat pattern (single crisp trigger per step — no double-stacking)
    if (pos === 2 || pos === 6 || pos === 10 || pos === 14) {
      this.playHiHat(t, 0.075, 0.12);
    } else if (pos % 2 === 0) {
      this.playHiHat(t, 0.038, 0.032);
    } else if (pos === 7 || pos === 15) {
      this.playHiHat(t, 0.032, 0.028);
    }

    // 4. Funky Nu-Disco Octave Synth Bassline (Am - F - Dm - Em)
    const roots = [45, 41, 38, 40]; // A2, F2, D2, E2
    const r = roots[bar];
    const bassPattern: (number | null)[] = [
      r, null, r + 12, r, null, r + 7, r + 12, null,
      r, null, r + 12, null, r + 7, r + 10, r + 12, r + 7,
    ];
    const bassMidi = bassPattern[pos];
    if (bassMidi !== null) {
      this.playFunkBass(t, bassMidi, stepSec * 1.45, 0.25);
    }

    // 5. Lush Detuned Juno Synth-Pop Chords (4-voice voicings for clean mobile polyphony)
    const chords = [
      [57, 60, 64, 71], // Am9
      [53, 57, 60, 64], // Fmaj7
      [50, 53, 57, 64], // Dm9
      [52, 55, 59, 62], // Em7
    ];
    if (pos === 0 || pos === 6 || pos === 10 || (sectionB && pos === 14)) {
      const dur = pos === 0 ? stepSec * 4.2 : stepSec * 2.1;
      this.playJunoChord(t, chords[bar], dur, pos === 0 ? 0.11 : 0.085);
    }

    // 6. Catchy Miami Synthwave Lead Hook (A melody / B octave-lift chorus!)
    const hookA: (number | null)[][] = [
      [76, null, 79, null, 81, null, 79, 76, null, 72, null, 74, 76, null, null, null],
      [76, null, 79, null, 81, null, 84, null, 81, null, 79, 76, null, null, null, null],
      [74, null, 76, null, 79, null, 76, 74, null, 72, null, 69, 72, null, 74, null],
      [76, null, null, 74, 72, null, 71, null, 74, null, 76, null, 79, null, null, null],
    ];
    const leadNote = hookA[bar][pos];
    if (leadNote !== null) {
      this.playLeadSynth(
        t,
        sectionB ? leadNote : leadNote - 12,
        stepSec * 2.1,
        sectionB ? 0.11 : 0.085,
        true,
      );
    }

    // 7. Sparkling 16th Synth Arp on Section B (bars 2 & 3)
    if (sectionB && pos % 2 === 1) {
      const chord = chords[bar];
      const arpNote = chord[(pos + bar) % chord.length] + 12;
      this.playPluckArp(t, arpNote, stepSec * 1.4, 0.055);
    }
  }

  /* ============================================================================
   * 98.2 FM COASTLINE DRIFT — Sunset Chillwave & Dream Funk (96 BPM)
   * Progression: Ebmaj9 -> Cm9 -> Abmaj7 -> Bb13
   * ============================================================================ */
  private stepCoastlineDrift(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    // 1. Laid-back sunset pocket beat
    if (pos === 0 || pos === 7 || pos === 10) {
      this.playKick(t, pos === 0 ? 0.34 : 0.2, 118, 42);
    }
    if (pos === 4 || pos === 12) {
      this.playRimSnare(t, 0.16);
    }
    if (pos % 2 === 0) {
      this.playHiHat(t, pos % 4 === 2 ? 0.05 : 0.025, 0.04);
    }

    // 2. Velvety Moog Sub-Bassline
    const bassRoots = [39, 36, 44, 46]; // Eb2, C2, Ab2, Bb2
    const br = bassRoots[bar];
    if (pos === 0) {
      this.playWarmSubBass(t, br, stepSec * 6.5, 0.28);
    } else if (pos === 7) {
      this.playWarmSubBass(t, br + 7, stepSec * 2.5, 0.2);
    } else if (pos === 10) {
      this.playWarmSubBass(t, br + (bar === 3 ? -2 : 5), stepSec * 5.2, 0.24);
    }

    // 3. Dreamy Rhodes Electric Piano Chords with Echo Shimmer
    const chords = [
      [58, 62, 65, 67, 70], // Ebmaj9
      [55, 58, 62, 63, 67], // Cm9
      [56, 60, 63, 67, 70], // Abmaj9
      [58, 62, 65, 68, 72], // Bb13
    ];
    if (pos === 0 || pos === 10) {
      this.playRhodesChord(t, chords[bar], stepSec * (pos === 0 ? 9.5 : 5.5), 0.13);
    }

    // 4. Singing Golden-Hour Analog Lead Melody
    const melody: (number | null)[][] = [
      [null, null, 74, null, 75, null, 79, null, 77, null, 74, null, 70, null, null, null],
      [null, null, 72, null, 74, null, 75, null, 79, null, 77, null, 75, null, 74, null],
      [null, null, 72, null, 75, null, 79, null, 82, null, 79, null, 75, null, null, null],
      [null, null, 77, null, 75, null, 74, null, 72, null, 74, null, 70, null, null, null],
    ];
    const mNote = melody[bar][pos];
    if (mNote !== null) {
      this.playLeadSynth(t, mNote, stepSec * 3.4, sectionB ? 0.1 : 0.075, false);
    }

    // 5. Gentle glassy sunset arpeggio sparkle
    if (sectionB && (pos === 2 || pos === 6 || pos === 12 || pos === 14)) {
      const c = chords[bar];
      this.playPluckArp(t, c[(pos / 2) % c.length] + 12, stepSec * 2.2, 0.048);
    }
  }

  /* ============================================================================
   * 91.7 FM AURELIA NOIR — Penthouse Neo-Soul & Midnight Skyline Jazz (82 BPM)
   * Progression: Dm9 -> G13 -> Cmaj9 -> A7#9
   * ============================================================================ */
  private stepAureliaNoir(
    bar: number,
    pos: number,
    sectionB: boolean,
    t: number,
    stepSec: number,
  ): void {
    // 1. Soft jazz kick & brushed ride swing
    if (pos === 0 || (bar % 2 === 1 && pos === 10)) {
      this.playKick(t, 0.22, 92, 42);
    }
    if (pos === 4 || pos === 12) {
      this.playRimSnare(t, 0.085);
    }
    if (pos === 0 || pos === 4 || pos === 7 || pos === 8 || pos === 12 || pos === 15) {
      this.playHiHat(t, pos % 4 === 0 ? 0.042 : 0.025, 0.08);
    }

    // 2. Walking Upright Plucked Bass
    const walkLines = [
      [38, 41, 43, 45], // Dm: D F G A
      [43, 47, 45, 41], // G13: G B A F
      [36, 40, 43, 47], // Cmaj9: C E G B
      [45, 43, 41, 40], // A7: A G F E
    ];
    if (pos % 4 === 0) {
      const note = walkLines[bar][pos / 4];
      this.playUprightBass(t, note, stepSec * 3.6, 0.28);
    }

    // 3. Velvety Penthouse Rhodes Jazz Voicings
    const chords = [
      [53, 57, 60, 64, 67], // Dm9
      [53, 57, 59, 64, 67], // G13
      [52, 55, 59, 62, 67], // Cmaj9
      [55, 58, 61, 64, 67], // A7b9/13
    ];
    if (pos === 0 || pos === 6 || (sectionB && pos === 11)) {
      this.playRhodesChord(t, chords[bar], stepSec * (pos === 0 ? 5.8 : 4.2), 0.125);
    }

    // 4. Expressive Midnight Lounge Sax / Muted Trumpet Synth Solo
    const jazzPhrase: (number | null)[][] = [
      [null, null, 69, null, null, 72, 74, null, 76, null, null, 74, 72, null, null, null],
      [null, 71, null, 74, null, null, 76, null, 74, null, 71, null, 69, null, null, null],
      [null, null, 67, null, 71, null, 74, null, 76, null, null, 79, 76, null, null, null],
      [null, 74, null, 73, null, 71, null, 69, null, null, 67, null, 69, null, null, null],
    ];
    const jNote = jazzPhrase[bar][pos];
    if (jNote !== null) {
      this.playJazzHorn(t, jNote, stepSec * 3.6, sectionB ? 0.1 : 0.08);
    }
  }

  /* ============================================================================
   * STUDIO INSTRUMENT SYNTHESIS PATCHES (All click-free envelopes!)
   * ============================================================================ */
  private playKick(t: number, vol: number, startHz: number, endHz: number): void {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  private playSnareClap(t: number, vol: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    // Snare body thump
    const body = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.07);
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(vol * 0.7, t + 0.004);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    body.connect(bg);
    bg.connect(this.dryBus);
    body.start(t);
    body.stop(t + 0.12);

    // Filtered noise clap shimmer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.9;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(vol * 0.85, t + 0.006);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.dryBus);
    if (this.echoSend) ng.connect(this.echoSend);
    src.start(t);
    src.stop(t + 0.18);
  }

  private playRimSnare(t: number, vol: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.035);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    osc.connect(g);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  private playHiHat(t: number, vol: number, dur: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 7400;
    hp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.dryBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private playFunkBass(t: number, midi: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq, t);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1650, t);
    filt.frequency.exponentialRampToValueAtTime(290, t + Math.min(0.16, dur));
    filt.Q.value = 2.8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filt);
    sub.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.02);
    sub.stop(t + dur + 0.02);
  }

  private playWarmSubBass(t: number, midi: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playUprightBass(t: number, midi: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.015, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.035);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(520, t);
    filt.frequency.exponentialRampToValueAtTime(190, t + dur * 0.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private playJunoChord(t: number, notes: number[], dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2200, t);
    filt.frequency.exponentialRampToValueAtTime(750, t + dur);
    filt.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    filt.connect(g);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);

    notes.forEach((m, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      osc.detune.setValueAtTime((i % 2 === 0 ? -6 : 6), t);
      osc.connect(filt);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  private playRhodesChord(t: number, notes: number[], dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);

    // 4-voice Rhodes electric piano with click-free bell overtone on top two voices
    const voiced = notes.slice(0, 4);
    voiced.forEach((m, i) => {
      if (!this.ctx) return;
      const freq = midiToFreq(m);
      const fund = this.ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, t);
      fund.detune.setValueAtTime(i % 2 === 0 ? -3 : 3, t);
      fund.connect(g);
      fund.onended = () => {
        try {
          fund.disconnect();
          if (i === voiced.length - 1) g.disconnect();
        } catch {
          // ignore
        }
      };
      fund.start(t);
      fund.stop(t + dur + 0.03);

      if (i >= 2) {
        const tine = this.ctx.createOscillator();
        tine.type = 'triangle';
        tine.frequency.setValueAtTime(freq * 2, t);
        const tg = this.ctx.createGain();
        tg.gain.setValueAtTime(0.0001, t);
        tg.gain.linearRampToValueAtTime(0.14, t + 0.009);
        tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        tine.connect(tg);
        tg.connect(g);
        tine.onended = () => {
          try {
            tine.disconnect();
            tg.disconnect();
          } catch {
            // ignore
          }
        };
        tine.start(t);
        tine.stop(t + 0.27);
      }
    });
  }

  private playLeadSynth(
    t: number,
    midi: number,
    dur: number,
    vol: number,
    bright: boolean,
  ): void {
    if (!this.ctx || !this.dryBus) return;
    const freq = midiToFreq(midi);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = bright ? 'sawtooth' : 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);
    osc1.detune.setValueAtTime(-5, t);

    // Subtle analog vibrato
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 5.4;
    lfoGain.gain.value = 5;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.detune);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(bright ? 3100 : 1600, t);
    filt.frequency.exponentialRampToValueAtTime(bright ? 1100 : 680, t + dur);
    filt.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;

    osc1.connect(filt);
    osc2.connect(g2);
    g2.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);

    lfo.start(t);
    osc1.start(t);
    osc2.start(t);
    lfo.stop(t + dur + 0.03);
    osc1.stop(t + dur + 0.03);
    osc2.stop(t + dur + 0.03);
  }

  private playPluckArp(t: number, midi: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playJazzHorn(t: number, midi: number, dur: number, vol: number): void {
    if (!this.ctx || !this.dryBus) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.055);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 4.8;
    lfoGain.gain.value = 7;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.detune);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(520, t);
    filt.frequency.linearRampToValueAtTime(1450, t + 0.09);
    filt.frequency.exponentialRampToValueAtTime(640, t + dur);
    filt.Q.value = 2.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(this.dryBus);
    if (this.echoSend) g.connect(this.echoSend);

    lfo.start(t);
    osc.start(t);
    lfo.stop(t + dur + 0.03);
    osc.stop(t + dur + 0.03);
  }

  public dispose(): void {
    this.stopAllPlayback();
    try {
      this.outputGain?.disconnect();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
