export interface TalkShowDialoguePart {
  speaker: string;
  style: string;
  text: string;
}

export interface TalkShowSpeakerConfig {
  speaker: string;
  voiceName: string;
}

export interface AudioAssetSpec {
  id: string;
  filename: string;
  category: 'radio' | 'sfx_loop' | 'sfx_oneshot' | 'scanner' | 'talk_show';
  label: string;
  model:
    | 'lyria-3-clip-preview'
    | 'lyria-3-pro-preview'
    | 'gemini-3.8-flash-lite-tts'
    | 'gemini-3.8-flash-tts';
  prompt: string;
  /** Optional TTS prebuilt voice name for tactical scanner chatter */
  voiceName?: string;
  /** Optional dual-speaker dialogue screenplay for talk_show segments */
  dialogueParts?: TalkShowDialoguePart[];
  /** Optional dual-speaker voice assignments (must equal 2 for multiSpeakerVoiceConfig) */
  speakers?: TalkShowSpeakerConfig[];
  /** Optional ffmpeg trim duration in seconds (for tight loops & crisp one-shot SFX) */
  trimSeconds?: number;
  /** Optional start offset in seconds before trimming (skips slow intro ramp) */
  startOffsetSec?: number;
  /** Crossfade tail into head for click-free seamless looping */
  seamlessLoopFadeSec?: number;
  /** Target integrated loudness in LUFS for balanced phone speaker playback */
  targetLufs?: number;
}

export const AUDIO_ASSET_MANIFEST: AudioAssetSpec[] = [
  // ============================================================================
  // 6 SIGNATURE AURELIA FM RADIO STATIONS (Studio-Quality Stereo MP3 Tracks)
  // ============================================================================
  {
    id: 'radio_vice_pulse',
    filename: 'radio_vice_pulse.mp3',
    category: 'radio',
    label: '104.5 FM VICE PULSE — Upbeat Synth-Pop & Nu-Disco',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental upbeat Miami synth-pop and nu-disco funk track at 124 BPM, glossy analog Juno synthesizer chords, punchy groovy octave synth bassline, crisp funk electric guitar riffs, energetic 80s-meets-modern club drum groove, bright coastal sunset nightlife vibe like a flagship open-world racing radio station, high-fidelity studio mix, no vocals, no lyrics, seamless groove.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },
  {
    id: 'radio_coastline_drift',
    filename: 'radio_coastline_drift.mp3',
    category: 'radio',
    label: '98.2 FM COASTLINE DRIFT — Golden-Hour Chillwave',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental golden-hour coastal chillwave and dream funk cruising track at 96 BPM, lush warm Fender Rhodes electric piano chords, velvety Moog bassline, laid-back pocket drum beat, shimmering sunset analog synth melody, breezy luxury ocean terrace atmosphere, crisp studio mastering, no vocals, no lyrics.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },
  {
    id: 'radio_aurelia_noir',
    filename: 'radio_aurelia_noir.mp3',
    category: 'radio',
    label: '91.7 FM AURELIA NOIR — Elegant Skyline Jazz & Neo-Soul',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental luxury penthouse neo-soul and midnight skyline lounge jazz at 82 BPM, warm brushed acoustic drums, smooth walking upright bass, rich Fender Rhodes jazz chords, expressive silky muted saxophone and trumpet motif, sophisticated upscale coastal night atmosphere, studio fidelity, no vocals, no lyrics.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },
  {
    id: 'radio_iron_horizon',
    filename: 'radio_iron_horizon.mp3',
    category: 'radio',
    label: '107.9 FM IRON HORIZON — Driving Classic & Modern Arena Rock',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental high-octane modern classic rock and open-highway arena rock track at 128 BPM, crunchy overdriven Gibson Les Paul electric guitar power chord riffs, soaring melodic lead guitar hook, driving punchy live acoustic rock drums, growling electric bass guitar, energetic coastal highway adrenaline vibe, crisp studio rock mastering, no vocals, no lyrics.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },
  {
    id: 'radio_metro_bass',
    filename: 'radio_metro_bass.mp3',
    category: 'radio',
    label: '95.3 FM METRO BASS — West Coast Hip-Hop & Cinematic Trap Beat',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental West Coast hip-hop and sleek luxury trap beat at 92 BPM, deep booming 808 sub-bass glides, crisp snappy snare and intricate hi-hat rolls, dark atmospheric Rhodes piano and moody synth lead hook, clean head-nodding downtown midnight cruising rap instrumental, modern studio mastering, no vocals, no lyrics, no rapping.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },
  {
    id: 'radio_canyon_gold',
    filename: 'radio_canyon_gold.mp3',
    category: 'radio',
    label: '101.1 FM CANYON GOLD — Modern Coastal Highway Country Rock',
    model: 'lyria-3-clip-preview',
    prompt:
      'Instrumental upbeat modern highway country rock track at 108 BPM, bright twangy Fender Telecaster electric guitar licks, crisp strummed steel-string acoustic guitar, warm singing pedal steel guitar melody, tight groovy country drums and warm upright-electric bass, sunny open-canyon golden hour cruising mood, crisp Nashville studio mix, no vocals, no lyrics.',
    seamlessLoopFadeSec: 0.45,
    targetLufs: -15,
  },

  // ============================================================================
  // 89.9 FM AURELIA TALK — Dual-Speaker Morning Drive Talk Show Segments
  // ============================================================================
  {
    id: 'talk_eric_dogfood',
    filename: 'talk_eric_dogfood.mp3',
    category: 'talk_show',
    label: '89.9 FM AURELIA TALK — Eric Lindberry Horseback Dogfood Delivery',
    model: 'gemini-3.8-flash-tts',
    prompt: 'Eric Lindberry horseback dogfood delivery to Franklin house talk show segment',
    speakers: [
      {speaker: 'Dale', voiceName: 'Fenrir'},
      {speaker: 'Margo', voiceName: 'Kore'},
    ],
    dialogueParts: [
      {
        speaker: 'Dale',
        style: 'Charismatic, upbeat morning talk-radio host telling a hilarious local story',
        text: "Dale: You're tuned into eighty-nine point nine, Aurelia Talk! <breath> Margo, we gotta kick off the hour talking about local legend Eric Lindberry, because the man just pulled off the wildest delivery anybody's ever seen.",
      },
      {
        speaker: 'Margo',
        style: 'Witty, lively radio co-host cracking up',
        text: "Margo: <laugh> Oh please tell me this is about the horse, Dale. |yeah| Half the neighborhood texted our studio line about it!",
      },
      {
        speaker: 'Dale',
        style: 'Animated, amused storyteller on FM talk radio',
        text: "Dale: I am not making a single word of this up! Eric Lindberry actually saddled up a real live horse and rode it all the way over to Franklin's house just to deliver five whole cases of dog food!",
      },
      {
        speaker: 'Margo',
        style: 'Amazed and laughing talk-radio co-host',
        text: "Margo: <gasp> Wait, five cases?! How on earth do you fit five cases of dog food on a horse without tipping sideways?",
      },
      {
        speaker: 'Dale',
        style: 'Enthusiastic, laughing morning radio host',
        text: "Dale: <laugh> That's the best part! He had two cases strapped tight on the left, two cases on the right, and the fifth case balanced right across the saddle in front of him like an old-west courier. Trotted right down the street, turned straight into Franklin's driveway, and Franklin's dogs went completely wild!",
      },
      {
        speaker: 'Margo',
        style: 'Playful, warm radio co-host wrapping up the bit',
        text: "Margo: |mhm| <laugh> Forget two-day shipping — if you need five cases of dog food delivered, you call Eric Lindberry and his stallion. Franklin owes that horse a whole sack of carrots!",
      },
    ],
    targetLufs: -14,
  },
  {
    id: 'talk_eric_dakota',
    filename: 'talk_eric_dakota.mp3',
    category: 'talk_show',
    label: '89.9 FM AURELIA TALK — Eric Hellcat Dodge Dakota Sleeper Build',
    model: 'gemini-3.8-flash-tts',
    prompt: 'Eric putting a Hellcat motor into an old Dodge Dakota sleeper talk show segment',
    speakers: [
      {speaker: 'Dale', voiceName: 'Fenrir'},
      {speaker: 'Margo', voiceName: 'Kore'},
    ],
    dialogueParts: [
      {
        speaker: 'Dale',
        style: 'Excited gearhead morning talk-radio host hyping a wild car build',
        text: "Dale: Alright, speaking of Eric Lindberry — wait till you hear what Eric is building in his garage right now. <breath> Word around town is Eric is putting a full-blown supercharged Hellcat motor into an old Dodge Dakota!",
      },
      {
        speaker: 'Margo',
        style: 'Shocked and delighted talk-radio co-host',
        text: "Margo: <gasp> Hold everything — a Hellcat motor inside an old Dodge Dakota pickup?! |yeah| Please tell me he's keeping the outside looking completely stock!",
      },
      {
        speaker: 'Dale',
        style: 'Hyped, grinning radio host',
        text: "Dale: Oh, a hundred percent! Faded old paint, regular pickup bed, looks like it's just cruising over to the hardware store — meanwhile there's over seven hundred supercharged horsepower stuffed under that hood. Man, oh man, that's going to be a sleeper!",
      },
      {
        speaker: 'Margo',
        style: 'Laughing, playful radio co-host',
        text: "Margo: <laugh> Can you imagine pulling up next to him at a stoplight in some brand-new exotic sports car, thinking it's just a beat-up old Dakota, and then that supercharger starts whining?",
      },
      {
        speaker: 'Dale',
        style: 'Energetic, laughing morning radio host',
        text: "Dale: <laugh> Nobody's gonna see it coming! Light turns green, and all they're gonna see is tire smoke and an old Dodge Dakota tailgate disappearing down the avenue. |mhm| Man, oh man, that thing is going to be the ultimate sleeper!",
      },
      {
        speaker: 'Margo',
        style: 'Warm, upbeat FM radio sign-off',
        text: "Margo: Keep it locked right here on eighty-nine point nine, Aurelia Talk — we'll let you know the second Eric fires that Hellcat Dakota up!",
      },
    ],
    targetLufs: -14,
  },
  {
    id: 'talk_eric_franklin_bbq',
    filename: 'talk_eric_franklin_bbq.mp3',
    category: 'talk_show',
    label: '89.9 FM AURELIA TALK — Eric & Franklin Turbo Backyard BBQ',
    model: 'gemini-3.8-flash-tts',
    prompt: 'Eric Lindberry and Franklin backyard barbecue leaf blower turbo grill talk show segment',
    speakers: [
      {speaker: 'Dale', voiceName: 'Fenrir'},
      {speaker: 'Margo', voiceName: 'Kore'},
    ],
    dialogueParts: [
      {
        speaker: 'Dale',
        style: 'Upbeat, amused morning talk-radio host telling a neighborhood comedy story',
        text: "Dale: Welcome back to eighty-nine point nine, Aurelia Talk! <breath> Margo, did you hear what happened at Franklin's backyard cookout on Sunday when he asked Eric Lindberry to help get the charcoal grill going?",
      },
      {
        speaker: 'Margo',
        style: 'Laughing, playful radio co-host',
        text: "Margo: <laugh> Oh no, Dale. Anytime Franklin hands Eric a match, somebody's calling the fire chief. |yeah| What did he do this time?",
      },
      {
        speaker: 'Dale',
        style: 'Animated, cracking-up morning show host',
        text: "Dale: Franklin says the coals are warming up a little slow, so Eric walks out to his truck, comes back with a commercial backpack leaf blower, and fires it straight into the bottom vent! <laugh> That barbecue sounded like a jet engine spooling up on the runway!",
      },
      {
        speaker: 'Margo',
        style: 'Gasping and laughing co-host',
        text: "Margo: <gasp> <laugh> Wait, did they blow Franklin's ribs clean over the fence?!",
      },
      {
        speaker: 'Dale',
        style: 'Warm, chuckling storyteller',
        text: "Dale: Not a single rib lost, Margo! Somehow the smoke smelled so good that half the block followed the plume straight to Franklin's gate with lawn chairs and potato salad. |mhm| Eric turned a quiet dinner into the biggest block party in Aurelia!",
      },
      {
        speaker: 'Margo',
        style: 'Cheerful, witty radio co-host',
        text: "Margo: <laugh> Note to self — invite Eric and Franklin to the next station picnic, just keep a fire extinguisher handy!",
      },
    ],
    targetLufs: -14,
  },
  {
    id: 'talk_eric_franklin_jetski',
    filename: 'talk_eric_franklin_jetski.mp3',
    category: 'talk_show',
    label: '89.9 FM AURELIA TALK — Eric vs Franklin Bay Jetski Showdown',
    model: 'gemini-3.8-flash-tts',
    prompt: 'Franklin and Eric Lindberry jetski race out in Aurelia Bay talk show segment',
    speakers: [
      {speaker: 'Dale', voiceName: 'Fenrir'},
      {speaker: 'Margo', voiceName: 'Kore'},
    ],
    dialogueParts: [
      {
        speaker: 'Dale',
        style: 'Excited sports-banter morning talk-radio host',
        text: "Dale: If you're flying or cruising past Aurelia Beach right now, look out over the turquoise water — the Aurelia Jetski Grand Prix is tearing up the marked lap buoys! <breath> And Margo, guess who entered the main heat?",
      },
      {
        speaker: 'Margo',
        style: 'Amused, knowing co-host',
        text: "Margo: |yeah| Please tell me Franklin finally challenged Eric Lindberry out on the water!",
      },
      {
        speaker: 'Dale',
        style: 'Hyped, laughing radio host',
        text: "Dale: He sure did! Franklin showed up in matching neon racing gear on a brand-new showroom jetski, talking smack at the start arch. Then Eric rolls down the boat ramp on a sun-faded nineteen ninety-six wave runner he stayed up till three in the morning tuning in his garage!",
      },
      {
        speaker: 'Margo',
        style: 'Excited, laughing co-host',
        text: "Margo: <gasp> Oh no, it's the Dodge Dakota sleeper all over again, except on water! <laugh> How did lap one go?",
      },
      {
        speaker: 'Dale',
        style: 'Energetic play-by-play host cracking up',
        text: "Dale: Green flag drops, Eric hits the throttle, and throws up a rooster tail thirty feet tall that soaked Franklin's visor before Turn One! |mhm| Franklin was laughing so hard he nearly missed the orange buoy, and now they're trading the lead every single lap!",
      },
      {
        speaker: 'Margo',
        style: 'Warm, upbeat radio host',
        text: "Margo: Go buzz over the bay and watch those buoys — Eric and Franklin are putting on a show out there on eighty-nine point nine, Aurelia Talk!",
      },
    ],
    targetLufs: -14,
  },
  {
    id: 'talk_eric_franklin_kites',
    filename: 'talk_eric_franklin_kites.mp3',
    category: 'talk_show',
    label: '89.9 FM AURELIA TALK — Eric & Franklin Giant Beach Kite Liftoff',
    model: 'gemini-3.8-flash-tts',
    prompt: 'Franklin and Eric Lindberry flying a giant stunt kite on Aurelia Beach talk show segment',
    speakers: [
      {speaker: 'Dale', voiceName: 'Fenrir'},
      {speaker: 'Margo', voiceName: 'Kore'},
    ],
    dialogueParts: [
      {
        speaker: 'Dale',
        style: 'Warm, storytelling morning radio host',
        text: "Dale: Speaking of the beach — have you seen all the colorful kites flying out by the boardwalk Ferris wheel today? <breath> That reminds me of last weekend when Franklin bought a massive twelve-foot stunt kite and asked Eric to hold the spool while he went to grab iced coffees.",
      },
      {
        speaker: 'Margo',
        style: 'Curious, giggling radio co-host',
        text: "Margo: <laugh> Wait — a twelve-foot stunt kite in a coastal breeze? |mhm| Tell me Eric didn't tie the string to his belt.",
      },
      {
        speaker: 'Dale',
        style: 'Cracking-up radio storyteller',
        text: "Dale: Worse! He wrapped both hands around the handle right as a big ocean gust rolled off the bay. <laugh> Next thing Franklin sees walking back from the boardwalk cafe is Eric Lindberry's boots hovering six feet off the sand, skimming sideways past three beach umbrellas!",
      },
      {
        speaker: 'Margo',
        style: 'Bursting out laughing co-host',
        text: "Margo: <laugh> <gasp> No way! Did Franklin drop the coffees to save him?",
      },
      {
        speaker: 'Dale',
        style: 'Grinning, amused host',
        text: "Dale: Franklin didn't spill a single drop! He just jogged underneath, caught Eric by the sneaker, and said, hey buddy, if you wanna fly over Aurelia, let's just take the VTOL! |yeah| Best beach comedy show of the summer!",
      },
      {
        speaker: 'Margo',
        style: 'Upbeat, bright FM sign-off',
        text: "Margo: <laugh> Never a dull day with Eric and Franklin — keep cruising with eighty-nine point nine, Aurelia Talk!",
      },
    ],
    targetLufs: -14,
  },

  // ============================================================================
  // TACTICAL MILITARY VTOL — 12 CLEAR, USEFUL POLICE & ATC RADIO SCANNER CLIPS
  // (Pure spoken transcripts only — zero meta-instructions so TTS never reads directions aloud!)
  // ============================================================================
  {
    id: 'scanner_tac_1',
    filename: 'scanner_tac_1.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 1 — Downtown Corridor Check',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Charon',
    prompt:
      'Air One to Dispatch. Downtown corridor is clear at eight hundred feet. Traffic light around Meridian Spire.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_2',
    filename: 'scanner_tac_2.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 2 — Coastal Tower Weather & Wind',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Kore',
    prompt:
      'Coastal Tower advisory. Surface winds zero nine zero at six knots. Altimeter two niner niner two. Visibility unrestricted.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_3',
    filename: 'scanner_tac_3.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 3 — Skyway Traffic Dispatch',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Fenrir',
    prompt:
      'Unit Twelve, high-speed pursuit southbound on the Coastal Skyway. Air support standing by over Harbor Depot.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_4',
    filename: 'scanner_tac_4.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 4 — Sierra Ridge & Snow Peak Pad',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Puck',
    prompt:
      'Sierra Ridge Radar. Western highlands clear of storm cells. Snow Peak summit pad is open for vertical arrivals.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_5',
    filename: 'scanner_tac_5.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 5 — Waterfront Landing Zones',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Aoede',
    prompt:
      'Central to Adam Four, ten-four. Waterfront Quarter is code four, all landing zones green.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_6',
    filename: 'scanner_tac_6.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 6 — USS Vanguard Carrier Flight Deck Clearance',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Orus',
    prompt:
      'USS Vanguard Flight Deck to inbound vertical craft. Deck landing pad is clear on heading two seven zero. Welcome aboard.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_7',
    filename: 'scanner_tac_7.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 7 — Pacifica Runway & West Pad',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Kore',
    prompt:
      'Pacifica Tower. Runway Two Seven active for departures. Vertical craft cleared direct to West Airfield pad.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_8',
    filename: 'scanner_tac_8.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 8 — Solstice Marina & Bay Patrol',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Charon',
    prompt:
      'Harbor Patrol Seven. Pleasure boats clear of Solstice Marina pier. Azure Bay shipping lane is open.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_9',
    filename: 'scanner_tac_9.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 9 — Red-Rock Dam Landing Pad',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Fenrir',
    prompt:
      'Red Rock Hydro Control. Spillway gates holding steady. Canyon ridge landing pad open for visual approach.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_10',
    filename: 'scanner_tac_10.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 10 — Bay Bridge & Emerald Key Patrol',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Puck',
    prompt:
      'Eagle Two over Bay Bridge, monitoring Emerald Key ferry traffic. Cruising at four hundred feet.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_11',
    filename: 'scanner_tac_11.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 11 — Helios Peninsula Patrol',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Aoede',
    prompt:
      'Dispatch, Lincoln Nine is ten-eight and clearing Helios Tech Peninsula. Skyway traffic moving smoothly.',
    targetLufs: -14,
  },
  {
    id: 'scanner_tac_12',
    filename: 'scanner_tac_12.mp3',
    category: 'scanner',
    label: 'TAC-SCANNER 12 — East Ocean & Carrier Beacon',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Orus',
    prompt:
      'East Ocean Control. Offshore wind farm turbines operating normally. USS Vanguard deck beacon active one point three kilometers east.',
    targetLufs: -14,
  },

  // ============================================================================
  // REALISTIC FUTURISTIC VTOL FLIGHT SOUNDSCAPES & ONE-SHOT SFX
  // ============================================================================
  {
    id: 'sfx_turbine_loop',
    filename: 'sfx_turbine_loop.mp3',
    category: 'sfx_loop',
    label: 'Electric VTOL Turbine & Ducted Fan Loop',
    model: 'lyria-3-clip-preview',
    prompt:
      'Continuous steady futuristic luxury electric VTOL aircraft turbine hum and smooth aerodynamic ducted fan propulsion drone, warm low-mid resonant aerospace engine texture, clean steady pitch, zero music beats, zero drums, zero melody, pure cinematic sci-fi vehicle engine sound design.',
    startOffsetSec: 4.0,
    trimSeconds: 7.0,
    seamlessLoopFadeSec: 0.65,
    targetLufs: -18,
  },
  {
    id: 'sfx_boost_loop',
    filename: 'sfx_boost_loop.mp3',
    category: 'sfx_loop',
    label: 'Plasma Afterburner Boost Thrust Loop',
    model: 'lyria-3-clip-preview',
    prompt:
      'Continuous powerful futuristic jet afterburner thruster roar and smooth high-speed aerodynamic wind rush, deep warm turbine thrust energy, steady sustained intensity, zero music, zero drums, zero melody, pure cinematic aerospace sound effect design.',
    startOffsetSec: 3.5,
    trimSeconds: 6.0,
    seamlessLoopFadeSec: 0.55,
    targetLufs: -16,
  },
  {
    id: 'sfx_liftoff',
    filename: 'sfx_liftoff.mp3',
    category: 'sfx_oneshot',
    label: 'VTOL Liftoff Turbine Spool-Up',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short crisp futuristic electric aircraft vertical takeoff spool-up sound effect, smooth rising harmonic jet turbine power surge with clean aerodynamic lift whoosh, cinematic sci-fi vehicle ignition sound design, no drums, no music melody.',
    startOffsetSec: 0.5,
    trimSeconds: 2.6,
    targetLufs: -15,
  },
  {
    id: 'sfx_touchdown',
    filename: 'sfx_touchdown.mp3',
    category: 'sfx_oneshot',
    label: 'Landing Gear Touchdown & Hydraulic Settle',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short realistic futuristic aircraft landing gear touchdown thump followed by soft pneumatic hydraulic suspension release hiss and turbine power-down hum, crisp cinematic vehicle sound effect, no music.',
    startOffsetSec: 0.3,
    trimSeconds: 1.8,
    targetLufs: -15,
  },
  {
    id: 'sfx_checkpoint',
    filename: 'sfx_checkpoint.mp3',
    category: 'sfx_oneshot',
    label: 'AR Waypoint Ring Pass Chime',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short crystalline futuristic avionics checkpoint confirmation chime with lush shimmering major chord harmonic bell and gentle high-tech air swoosh, clean sleek UI reward sound effect, no drums.',
    startOffsetSec: 0.2,
    trimSeconds: 1.6,
    targetLufs: -15,
  },
  {
    id: 'sfx_mission_complete',
    filename: 'sfx_mission_complete.mp3',
    category: 'sfx_oneshot',
    label: 'Mission Complete Luxury Stinger',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short triumphant 3-second luxury sci-fi victory fanfare stinger, warm cinematic brass swell and shimmering futuristic synth chord resolution, sleek console game mission complete reward jingle, crisp studio mix.',
    startOffsetSec: 0.2,
    trimSeconds: 3.6,
    targetLufs: -14,
  },
  {
    id: 'sfx_access_denied',
    filename: 'sfx_access_denied.mp3',
    category: 'scanner',
    label: 'Security Terminal — Access Denied Voice Warning',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Charon',
    prompt: 'Access denied! Unauthorized override code detected.',
    targetLufs: -12,
  },
  {
    id: 'sfx_godmode_granted',
    filename: 'sfx_godmode_granted.mp3',
    category: 'scanner',
    label: 'Security Terminal — God Mode Override Confirmed Voice',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Fenrir',
    prompt:
      'Override accepted. God mode enabled. Maximum credits, full fleet, and all upgrades unlocked.',
    targetLufs: -13,
  },
  // ============================================================================
  // EXPANDED GAMEPLAY SFX (Discoveries, Stunts, Sonic Boom, Dispatch, Photo, Ghost)
  // ============================================================================
  {
    id: 'sfx_discovery',
    filename: 'sfx_discovery.mp3',
    category: 'sfx_oneshot',
    label: 'Pilot Passport Landmark Discovery Fanfare',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short luminous futuristic discovery reward chime, crystalline rising arpeggio bell chord with warm shimmering sci-fi harmonic sparkle, sleek exploration landmark unlocked sound effect, no drums, clean studio finish.',
    startOffsetSec: 0.2,
    trimSeconds: 2.2,
    targetLufs: -14,
  },
  {
    id: 'sfx_stunt_combo',
    filename: 'sfx_stunt_combo.mp3',
    category: 'sfx_oneshot',
    label: 'Aerobatic Stunt & Near-Miss Combo Surge',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short exhilarating futuristic flight stunt combo sound effect, fast aerodynamic air whoosh combined with crisp rising electronic synth power-up chime, clean high-tech arcade aviation feedback, no drums.',
    startOffsetSec: 0.2,
    trimSeconds: 1.4,
    targetLufs: -14,
  },
  {
    id: 'sfx_sonic_boom',
    filename: 'sfx_sonic_boom.mp3',
    category: 'sfx_oneshot',
    label: 'Supersonic Mach Cone Shockwave Boom',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short powerful realistic supersonic jet sonic boom shockwave punch, deep resonant sub-bass pressure crack followed by sleek high-speed aerodynamic vapor rush, pure cinematic aerospace SFX, zero music, zero drums.',
    startOffsetSec: 0.2,
    trimSeconds: 2.1,
    targetLufs: -13,
  },
  {
    id: 'sfx_dispatch_alert',
    filename: 'sfx_dispatch_alert.mp3',
    category: 'scanner',
    label: 'Live Free-Flight Radio Dispatch Incoming Alert',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Kore',
    prompt: 'Aurelia Dispatch alert! Live coastal assignment active. Check your HUD marker.',
    targetLufs: -13,
  },
  {
    id: 'sfx_flare_drop',
    filename: 'sfx_flare_drop.mp3',
    category: 'sfx_oneshot',
    label: 'Coast Guard Rescue Smoke Flare Launch',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short crisp pneumatic flare gun pop launch followed by bright pressurized magnesium smoke flare hiss and sizzle crackle, realistic aviation maritime rescue sound effect, no music, no drums.',
    startOffsetSec: 0.2,
    trimSeconds: 2.0,
    targetLufs: -14,
  },
  {
    id: 'sfx_camera_shutter',
    filename: 'sfx_camera_shutter.mp3',
    category: 'sfx_oneshot',
    label: 'Photo Mode Precision Drone Camera Shutter',
    model: 'lyria-3-clip-preview',
    prompt:
      'Ultra-short crisp mechanical DSLR camera shutter click snap with subtle high-tech digital focus confirmation beep, clean dry photography sound effect, no music, no reverb tail.',
    startOffsetSec: 0.1,
    trimSeconds: 0.7,
    targetLufs: -14,
  },
  {
    id: 'sfx_ghost_pb',
    filename: 'sfx_ghost_pb.mp3',
    category: 'sfx_oneshot',
    label: 'New Personal Best Ghost Split Chime',
    model: 'lyria-3-clip-preview',
    prompt:
      'Short triumphant futuristic racing personal-best split chime, bright glassy twin ascending synth bells with sleek holographic shimmer, clean sci-fi UI celebration sound effect, no drums.',
    startOffsetSec: 0.2,
    trimSeconds: 1.8,
    targetLufs: -14,
  },
  {
    id: 'sfx_dispatch_complete',
    filename: 'sfx_dispatch_complete.mp3',
    category: 'scanner',
    label: 'Live Dispatch Completed Radio Confirmation',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Orus',
    prompt: 'Dispatch confirmed! Great flying, pilot. Bonus credits wired to your account.',
    targetLufs: -13,
  },
  {
    id: 'sfx_stadium_interfere',
    filename: 'sfx_stadium_interfere.mp3',
    category: 'scanner',
    label: 'Aurelia Grand Stadium PA Penalty Voice Warning',
    model: 'gemini-3.8-flash-lite-tts',
    voiceName: 'Fenrir',
    prompt: 'Please do not interfere.',
    targetLufs: -12,
  },
];
