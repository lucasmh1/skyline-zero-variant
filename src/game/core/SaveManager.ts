import {
  AIRCRAFT_CATALOG,
  DAILY_REWARD_SCHEDULE,
  DISCOVERY_CATALOG,
  getDefaultCustomization,
  getXpForLevel,
  SECRET_MILITARY_AIRCRAFT_ID,
  UPGRADE_CATALOG,
} from '../data/catalog';
import type {
  AircraftCustomization,
  ChallengeHighScoreEntry,
  DailyLoginState,
  DailyRewardDay,
  EffectiveFlightStats,
  GhostFrame,
  PlayerSaveData,
  UpgradeKey,
  UpgradeLevels,
} from '../types';

const STORAGE_KEY = 'skyline_zero_save_v1';
const SAVE_VERSION = 6;
const MAX_HIGH_SCORES_PER_COURSE = 5;

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultDailyLogin(): DailyLoginState {
  return {
    claimedDays: 0,
    lastClaimDate: null,
    collectedPartIds: [],
    secretCraftUnlocked: false,
  };
}

export function createEmptyUpgrades(): UpgradeLevels {
  return {
    enginePower: 0,
    maxSpeed: 0,
    verticalThrust: 0,
    handling: 0,
    boostCapacity: 0,
    energyCapacity: 0,
    armor: 0,
    efficiency: 0,
  };
}

export function createDefaultSave(): PlayerSaveData {
  const starter = AIRCRAFT_CATALOG[0];
  const upgrades: Record<string, UpgradeLevels> = {};
  const customizations: Record<string, AircraftCustomization> = {};

  for (const craft of AIRCRAFT_CATALOG) {
    upgrades[craft.id] = createEmptyUpgrades();
    customizations[craft.id] = getDefaultCustomization(craft);
  }

  return {
    version: SAVE_VERSION,
    callsign: 'VANGUARD-01',
    credits: 2500,
    xp: 0,
    level: 1,
    selectedAircraftId: starter.id,
    ownedAircraftIds: [starter.id],
    upgrades,
    customizations,
    missionRecords: {},
    challengeHighScores: {},
    discoveredIds: [],
    courseGhosts: {},
    dailyLogin: createDefaultDailyLogin(),
    settings: {
      graphicsQuality: 'medium',
      controlsMode: 'beginner',
      timeOfDay: 'day',
      dynamicTimeCycle: false,
      weatherMode: 'auto',
      chaseDistance: 'medium',
      masterVolume: 0.75,
      engineVolume: 0.65,
      sfxVolume: 0.8,
      radioVolume: 0.72,
      radioStation: 'vice_pulse',
      muted: false,
      invertPitch: true,
      tiltSteering: false,
      tiltSensitivity: 1.15,
      invertTiltPitch: true,
      hapticsEnabled: true,
      showFps: false,
    },
    stats: {
      totalFlightSec: 0,
      totalDistanceKm: 0,
      missionsCompleted: 0,
      perfectLandings: 0,
      ringsCleared: 0,
      totalCreditsEarned: 2500,
      dispatchesCompleted: 0,
      bestStuntCombo: 0,
    },
  };
}

function sanitizeHighScores(
  raw: unknown,
): Record<string, ChallengeHighScoreEntry[]> {
  const out: Record<string, ChallengeHighScoreEntry[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [courseId, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const valid: ChallengeHighScoreEntry[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Partial<ChallengeHighScoreEntry>;
      if (typeof e.score !== 'number' || !Number.isFinite(e.score)) continue;
      if (typeof e.timeSec !== 'number' || !Number.isFinite(e.timeSec)) continue;
      valid.push({
        id: typeof e.id === 'string' ? e.id : `${courseId}_${valid.length}`,
        callsign: typeof e.callsign === 'string' ? e.callsign.slice(0, 18) : 'PILOT',
        score: Math.max(0, Math.round(e.score)),
        timeSec: Math.max(0.1, Number(e.timeSec.toFixed(2))),
        grade: e.grade === 'S' || e.grade === 'A' || e.grade === 'B' || e.grade === 'C' ? e.grade : 'C',
        aircraftId: typeof e.aircraftId === 'string' ? e.aircraftId : AIRCRAFT_CATALOG[0].id,
        aircraftName: typeof e.aircraftName === 'string' ? e.aircraftName : AIRCRAFT_CATALOG[0].name,
        cleanRun: Boolean(e.cleanRun),
        dateIso: typeof e.dateIso === 'string' ? e.dateIso : new Date().toISOString(),
      });
    }
    valid.sort((a, b) => b.score - a.score || a.timeSec - b.timeSec);
    out[courseId] = valid.slice(0, MAX_HIGH_SCORES_PER_COURSE);
  }
  return out;
}

function sanitizeCourseGhosts(raw: unknown): Record<string, GhostFrame[]> {
  const out: Record<string, GhostFrame[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [courseId, frames] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(frames) || frames.length < 4) continue;
    const cleaned: GhostFrame[] = [];
    for (let i = 0; i < Math.min(frames.length, 2400); i++) {
      const f = frames[i];
      if (Array.isArray(f) && f.length === 8 && f.every((n) => typeof n === 'number' && Number.isFinite(n))) {
        cleaned.push([f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7]]);
      }
    }
    if (cleaned.length >= 4) {
      out[courseId] = cleaned;
    }
  }
  return out;
}

function sanitizeSave(raw: unknown): PlayerSaveData {
  const defaults = createDefaultSave();
  if (!raw || typeof raw !== 'object') return defaults;
  const src = raw as Partial<PlayerSaveData>;

  const owned = Array.isArray(src.ownedAircraftIds)
    ? src.ownedAircraftIds.filter(
        (id): id is string =>
          typeof id === 'string' && AIRCRAFT_CATALOG.some((a) => a.id === id),
      )
    : defaults.ownedAircraftIds;

  if (!owned.includes(AIRCRAFT_CATALOG[0].id)) {
    owned.unshift(AIRCRAFT_CATALOG[0].id);
  }

  const rawDaily = src.dailyLogin;
  const claimedDays =
    typeof rawDaily?.claimedDays === 'number' && Number.isFinite(rawDaily.claimedDays)
      ? Math.max(0, Math.min(7, Math.floor(rawDaily.claimedDays)))
      : 0;
  const validPartIds = new Set(DAILY_REWARD_SCHEDULE.map((d) => d.partId));
  const collectedPartIds = Array.isArray(rawDaily?.collectedPartIds)
    ? Array.from(
        new Set(
          rawDaily.collectedPartIds.filter(
            (id): id is string => typeof id === 'string' && validPartIds.has(id),
          ),
        ),
      )
    : DAILY_REWARD_SCHEDULE.slice(0, claimedDays).map((d) => d.partId);
  // Ensure part list always matches at least claimedDays
  for (let i = 0; i < claimedDays; i++) {
    const pid = DAILY_REWARD_SCHEDULE[i]?.partId;
    if (pid && !collectedPartIds.includes(pid)) collectedPartIds.push(pid);
  }
  const secretCraftUnlocked =
    Boolean(rawDaily?.secretCraftUnlocked) || claimedDays >= 7 || collectedPartIds.length >= 7;

  if (secretCraftUnlocked && !owned.includes(SECRET_MILITARY_AIRCRAFT_ID)) {
    owned.push(SECRET_MILITARY_AIRCRAFT_ID);
  }

  const sanitizedDaily: DailyLoginState = {
    claimedDays: secretCraftUnlocked ? 7 : claimedDays,
    lastClaimDate: typeof rawDaily?.lastClaimDate === 'string' ? rawDaily.lastClaimDate : null,
    collectedPartIds,
    secretCraftUnlocked,
  };

  const selectedId =
    typeof src.selectedAircraftId === 'string' && owned.includes(src.selectedAircraftId)
      ? src.selectedAircraftId
      : owned[0];

  const mergedUpgrades: Record<string, UpgradeLevels> = {};
  const mergedCustom: Record<string, AircraftCustomization> = {};

  for (const craft of AIRCRAFT_CATALOG) {
    const srcU = src.upgrades?.[craft.id];
    const baseU = createEmptyUpgrades();
    if (srcU && typeof srcU === 'object') {
      for (const def of UPGRADE_CATALOG) {
        const val = Number((srcU as Record<string, unknown>)[def.key] ?? 0);
        baseU[def.key] = Number.isFinite(val)
          ? Math.max(0, Math.min(def.maxLevel, Math.floor(val)))
          : 0;
      }
    }
    mergedUpgrades[craft.id] = baseU;

    const defC = getDefaultCustomization(craft);
    const srcC = src.customizations?.[craft.id];
    let paintHex = typeof srcC?.paintHex === 'string' ? srcC.paintHex : defC.paintHex;
    let paintName = typeof srcC?.paintName === 'string' ? srcC.paintName : defC.paintName;
    let finish = srcC?.finish ?? defC.finish;
    let skin = srcC?.skin ?? defC.skin;

    // Enforce military-grade paint / finish / skin restrictions (Dark Green or Matte Black only)
    if (craft.allowedPaints && craft.allowedPaints.length > 0) {
      const matched = craft.allowedPaints.find(
        (p) => p.hex.toLowerCase() === paintHex.toLowerCase(),
      );
      if (matched) {
        paintHex = matched.hex;
        paintName = matched.name;
      } else {
        paintHex = craft.allowedPaints[0].hex;
        paintName = craft.allowedPaints[0].name;
      }
    }
    if (craft.allowedFinishes && !craft.allowedFinishes.includes(finish)) {
      finish = craft.allowedFinishes[0];
    }
    if (craft.allowedSkins && !craft.allowedSkins.includes(skin)) {
      skin = craft.allowedSkins[0];
    }

    mergedCustom[craft.id] = {
      paintHex,
      paintName,
      finish,
      skin,
      thrusterFx: srcC?.thrusterFx ?? defC.thrusterFx,
      interior: srcC?.interior ?? defC.interior,
    };
  }

  return {
    version: SAVE_VERSION,
    callsign:
      typeof src.callsign === 'string' && src.callsign.trim().length > 0
        ? src.callsign.trim().slice(0, 18)
        : defaults.callsign,
    credits:
      typeof src.credits === 'number' && Number.isFinite(src.credits) && src.credits >= 0
        ? Math.floor(src.credits)
        : defaults.credits,
    xp:
      typeof src.xp === 'number' && Number.isFinite(src.xp) && src.xp >= 0
        ? Math.floor(src.xp)
        : defaults.xp,
    level:
      typeof src.level === 'number' && Number.isFinite(src.level) && src.level >= 1
        ? Math.floor(src.level)
        : defaults.level,
    selectedAircraftId: selectedId,
    ownedAircraftIds: owned,
    upgrades: mergedUpgrades,
    customizations: mergedCustom,
    missionRecords:
      src.missionRecords && typeof src.missionRecords === 'object'
        ? {...src.missionRecords}
        : {},
    challengeHighScores: sanitizeHighScores(src.challengeHighScores),
    discoveredIds: Array.isArray(src.discoveredIds)
      ? Array.from(
          new Set(
            src.discoveredIds.filter(
              (id): id is string =>
                typeof id === 'string' && DISCOVERY_CATALOG.some((d) => d.id === id),
            ),
          ),
        )
      : [],
    courseGhosts: sanitizeCourseGhosts(src.courseGhosts),
    dailyLogin: sanitizedDaily,
    settings: {
      ...defaults.settings,
      ...(src.settings && typeof src.settings === 'object' ? src.settings : {}),
      // Migrate v1 saves so newly requested inverted up/down controls activate immediately
      ...((src.version ?? 1) < 2 ? {invertPitch: true} : {}),
      // Migrate v1/v2 saves from dim sunset default to bright coastal daylight
      ...((src.version ?? 1) < 3 && src.settings?.timeOfDay === 'sunset' ? {timeOfDay: 'day'} : {}),
    },
    stats: {
      ...defaults.stats,
      ...(src.stats && typeof src.stats === 'object' ? src.stats : {}),
    },
  };
}

export class SaveManager {
  static load(): PlayerSaveData {
    try {
      // Check Android native bridge backup first if available
      if (window.SkylineAndroid?.loadData) {
        const nativeRaw = window.SkylineAndroid.loadData();
        if (nativeRaw && nativeRaw.length > 2) {
          return sanitizeSave(JSON.parse(nativeRaw));
        }
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return sanitizeSave(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  }

  static save(data: PlayerSaveData): void {
    try {
      const serialized = JSON.stringify(data);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      if (window.SkylineAndroid?.saveData) {
        window.SkylineAndroid.saveData(serialized);
      }
    } catch {
      // Storage quota or private mode; ignore silently to keep gameplay smooth
    }
  }

  static reset(): PlayerSaveData {
    const fresh = createDefaultSave();
    SaveManager.save(fresh);
    return fresh;
  }

  static recordChallengeHighScore(
    existingBoard: ChallengeHighScoreEntry[] | undefined,
    entry: ChallengeHighScoreEntry,
  ): {
    updatedBoard: ChallengeHighScoreEntry[];
    rank: number | null;
    isNewHighScore: boolean;
    isNewBestTime: boolean;
  } {
    const prev = existingBoard ? [...existingBoard] : [];
    const prevBestScore = prev.length > 0 ? prev[0].score : 0;
    const prevBestTime = prev.reduce(
      (min, item) => (item.timeSec < min ? item.timeSec : min),
      Infinity,
    );

    const merged = [...prev, entry].sort((a, b) => b.score - a.score || a.timeSec - b.timeSec);
    const trimmed = merged.slice(0, MAX_HIGH_SCORES_PER_COURSE);
    const idx = trimmed.findIndex((item) => item.id === entry.id);

    return {
      updatedBoard: trimmed,
      rank: idx >= 0 ? idx + 1 : null,
      isNewHighScore: entry.score > prevBestScore,
      isNewBestTime: entry.timeSec < prevBestTime,
    };
  }

  static applyXpGain(
    save: PlayerSaveData,
    xpGain: number,
  ): {xp: number; level: number; leveledUp: boolean} {
    let xp = save.xp + Math.max(0, Math.floor(xpGain));
    let level = save.level;
    let leveledUp = false;

    while (xp >= getXpForLevel(level)) {
      xp -= getXpForLevel(level);
      level += 1;
      leveledUp = true;
    }

    return {xp, level, leveledUp};
  }

  static canClaimDailyReward(save: PlayerSaveData, now = new Date()): boolean {
    if (save.dailyLogin.claimedDays >= 7 || save.dailyLogin.secretCraftUnlocked) {
      return false;
    }
    const today = getLocalDateKey(now);
    return save.dailyLogin.lastClaimDate !== today;
  }

  static claimDailyReward(
    save: PlayerSaveData,
    now = new Date(),
  ): {
    updatedSave: PlayerSaveData;
    claimedDay: DailyRewardDay | null;
    unlockedSecretCraft: boolean;
  } {
    const current = save.dailyLogin;
    if (current.claimedDays >= 7 || current.secretCraftUnlocked) {
      return {updatedSave: save, claimedDay: null, unlockedSecretCraft: false};
    }

    const today = getLocalDateKey(now);
    if (current.lastClaimDate === today) {
      return {updatedSave: save, claimedDay: null, unlockedSecretCraft: false};
    }

    const nextIndex = current.claimedDays; // 0..6
    const reward = DAILY_REWARD_SCHEDULE[nextIndex];
    if (!reward) {
      return {updatedSave: save, claimedDay: null, unlockedSecretCraft: false};
    }

    const newClaimedDays = nextIndex + 1;
    const newParts = Array.from(new Set([...current.collectedPartIds, reward.partId]));
    const unlockedSecretCraft = newClaimedDays >= 7;
    const owned = unlockedSecretCraft && !save.ownedAircraftIds.includes(SECRET_MILITARY_AIRCRAFT_ID)
      ? [...save.ownedAircraftIds, SECRET_MILITARY_AIRCRAFT_ID]
      : save.ownedAircraftIds;

    const updatedSave: PlayerSaveData = {
      ...save,
      credits: save.credits + reward.credits,
      ownedAircraftIds: owned,
      dailyLogin: {
        claimedDays: newClaimedDays,
        lastClaimDate: today,
        collectedPartIds: newParts,
        secretCraftUnlocked: unlockedSecretCraft,
      },
      stats: {
        ...save.stats,
        totalCreditsEarned: save.stats.totalCreditsEarned + reward.credits,
      },
    };

    return {updatedSave, claimedDay: reward, unlockedSecretCraft};
  }

  static applyGodMode(save: PlayerSaveData): PlayerSaveData {
    const allOwnedIds = AIRCRAFT_CATALOG.map((craft) => craft.id);
    const maxUpgrades: Record<string, UpgradeLevels> = {};

    for (const craft of AIRCRAFT_CATALOG) {
      const levels = createEmptyUpgrades();
      for (const def of UPGRADE_CATALOG) {
        levels[def.key] = def.maxLevel;
      }
      maxUpgrades[craft.id] = levels;
    }

    const allPartIds = DAILY_REWARD_SCHEDULE.map((d) => d.partId);
    const maxCredits = 99_999_999;

    return {
      ...save,
      credits: maxCredits,
      level: 99,
      xp: 0,
      ownedAircraftIds: allOwnedIds,
      selectedAircraftId: SECRET_MILITARY_AIRCRAFT_ID,
      upgrades: maxUpgrades,
      dailyLogin: {
        claimedDays: 7,
        lastClaimDate: getLocalDateKey(),
        collectedPartIds: allPartIds,
        secretCraftUnlocked: true,
      },
      stats: {
        ...save.stats,
        totalCreditsEarned: Math.max(save.stats.totalCreditsEarned, maxCredits),
      },
    };
  }
}

export function computeEffectiveStats(
  aircraftId: string,
  upgrades: UpgradeLevels,
): EffectiveFlightStats {
  const spec = AIRCRAFT_CATALOG.find((a) => a.id === aircraftId) ?? AIRCRAFT_CATALOG[0];
  const b = spec.baseStats;

  const pLvl = upgrades.enginePower ?? 0;
  const sLvl = upgrades.maxSpeed ?? 0;
  const vLvl = upgrades.verticalThrust ?? 0;
  const hLvl = upgrades.handling ?? 0;
  const bLvl = upgrades.boostCapacity ?? 0;
  const eLvl = upgrades.energyCapacity ?? 0;
  const aLvl = upgrades.armor ?? 0;
  const fLvl = upgrades.efficiency ?? 0;

  const acceleration = 22 + b.enginePower * 0.34 + pLvl * 4.2;
  const maxSpeed = b.maxSpeed + sLvl * 6.5;
  const maxVerticalSpeed = 16 + b.verticalThrust * 0.16 + vLvl * 2.4;
  const verticalAccel = 20 + b.verticalThrust * 0.25 + vLvl * 3.5;

  const handlingNorm = b.handling + hLvl * 5.2;
  const pitchRate = 1.05 + handlingNorm * 0.0085;
  const yawRate = 1.15 + handlingNorm * 0.011;
  const rollRate = 1.45 + handlingNorm * 0.012;

  const boostSeconds = b.boostCapacity + bLvl * 1.15;
  const boostDrainRate = 100 / Math.max(3.5, boostSeconds);
  const energyRegenRate = 9 + b.energyCapacity * 0.11 + eLvl * 2.6;
  const maxArmor = Math.round(b.armor + aLvl * 24);
  const dragFactor = Math.max(0.22, 0.56 - (b.efficiency + fLvl * 5) * 0.0024);

  const clamp100 = (n: number) => Math.max(5, Math.min(100, Math.round(n)));

  const display: Record<UpgradeKey, number> = {
    enginePower: clamp100(b.enginePower * 0.72 + pLvl * 5.8),
    maxSpeed: clamp100((maxSpeed / 155) * 100),
    verticalThrust: clamp100(b.verticalThrust * 0.72 + vLvl * 5.6),
    handling: clamp100(b.handling * 0.72 + hLvl * 5.6),
    boostCapacity: clamp100((boostSeconds / 15) * 100),
    energyCapacity: clamp100(b.energyCapacity * 0.72 + eLvl * 5.6),
    armor: clamp100((maxArmor / 280) * 100),
    efficiency: clamp100(b.efficiency * 0.72 + fLvl * 5.6),
  };

  return {
    acceleration,
    maxSpeed,
    maxVerticalSpeed,
    verticalAccel,
    pitchRate,
    yawRate,
    rollRate,
    boostMultiplier: 1.42 + pLvl * 0.03,
    boostDrainRate,
    energyRegenRate,
    maxArmor,
    dragFactor,
    display,
  };
}
