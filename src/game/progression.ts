/**
 * Pure decoupled monetization, cosmetic skin catalog, upgrade math,
 * daily streak rewards, and run coin reward calculations.
 */

export type FlashlightSkinId = 'classic' | 'petromaks' | 'tactical' | 'emerald' | 'crimson';

export interface FlashlightSkinDef {
  id: FlashlightSkinId;
  name: string;
  description: string;
  priceCoins: number;
  lightColor: number; // Three.js hex color
  swatchHex: string;
  intensityBoost: number;
}

export const FLASHLIGHT_SKINS: readonly FlashlightSkinDef[] = [
  {
    id: 'classic',
    name: 'Senter Klasik',
    description: 'Cahaya bohlam hangat bawaan motor.',
    priceCoins: 0,
    lightColor: 0xfff1d6,
    swatchHex: '#fff1d6',
    intensityBoost: 1.0,
  },
  {
    id: 'petromaks',
    name: 'Petromaks Amber',
    description: 'Sinar emas hangat khas lampu minyak desa.',
    priceCoins: 180,
    lightColor: 0xffb347,
    swatchHex: '#ffb347',
    intensityBoost: 1.12,
  },
  {
    id: 'tactical',
    name: 'Taktis Dingin',
    description: 'LED putih kebiruan tajam menembus kabut.',
    priceCoins: 320,
    lightColor: 0xcbe8ff,
    swatchHex: '#cbe8ff',
    intensityBoost: 1.22,
  },
  {
    id: 'emerald',
    name: 'Mistis Zamrud',
    description: 'Sorot hijau tenang penanda jalur sawah.',
    priceCoins: 480,
    lightColor: 0x7effc4,
    swatchHex: '#7effc4',
    intensityBoost: 1.16,
  },
  {
    id: 'crimson',
    name: 'Api Merah',
    description: 'Cahaya merah bara untuk sensasi horor ekstra.',
    priceCoins: 750,
    lightColor: 0xff5a4f,
    swatchHex: '#ff5a4f',
    intensityBoost: 1.25,
  },
] as const;

export const MAX_UPGRADE_LEVEL = 4;

export const FLASHLIGHT_UPGRADE_COSTS: readonly number[] = [0, 120, 260, 480];
export const STAMINA_UPGRADE_COSTS: readonly number[] = [0, 140, 290, 520];

export const DAILY_REWARD_COINS: readonly number[] = [35, 50, 70, 95, 125, 160, 240];

export const FREE_AD_COINS_REWARD = 60;
export const MIN_LEADERBOARD_TIME_SEC = 18;

export interface PlayerProfile {
  coins: number;
  ownedSkins: FlashlightSkinId[];
  equippedSkinId: FlashlightSkinId;
  flashlightLevel: number; // 1..4
  staminaLevel: number; // 1..4
  dailyStreak: number; // 0..7
  lastDailyClaimDate: string; // YYYY-MM-DD or ''
  bestTimeSec: number | null;
  totalRuns: number;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  clearTimeSec: number;
  equippedSkinId: FlashlightSkinId;
}

export interface ComputedUpgrades {
  flashlightDistance: number;
  flashlightAngle: number;
  flashlightIntensity: number;
  flashlightColor: number;
  staminaDrainRate: number;
  staminaRegenRate: number;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    coins: 0,
    ownedSkins: ['classic'],
    equippedSkinId: 'classic',
    flashlightLevel: 1,
    staminaLevel: 1,
    dailyStreak: 0,
    lastDailyClaimDate: '',
    bestTimeSec: null,
    totalRuns: 0,
  };
}

export function getSkinById(id: string): FlashlightSkinDef {
  return FLASHLIGHT_SKINS.find((s) => s.id === id) ?? FLASHLIGHT_SKINS[0];
}

export function getUpgradeCost(type: 'flashlight' | 'stamina', currentLevel: number): number | null {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return null;
  const table = type === 'flashlight' ? FLASHLIGHT_UPGRADE_COSTS : STAMINA_UPGRADE_COSTS;
  return table[currentLevel] ?? null;
}

export function computeEffectiveUpgrades(profile: PlayerProfile): ComputedUpgrades {
  const skin = getSkinById(profile.equippedSkinId);
  const fl = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(profile.flashlightLevel)));
  const st = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(profile.staminaLevel)));

  return {
    flashlightDistance: 36 + (fl - 1) * 9,
    flashlightAngle: Math.PI / 5.4 + (fl - 1) * 0.065,
    flashlightIntensity: (27 + (fl - 1) * 5.5) * skin.intensityBoost,
    flashlightColor: skin.lightColor,
    staminaDrainRate: Math.max(14, 24 - (st - 1) * 2.8),
    staminaRegenRate: 15 + (st - 1) * 3.8,
  };
}

export function calculateRunCoins(params: {
  distanceTraveledM: number;
  won: boolean;
  elapsedSec: number;
}): number {
  const clampedDist = Math.max(0, Math.min(210, Math.round(params.distanceTraveledM)));
  let coins = Math.floor(clampedDist / 5); // ~1 coin per 5m (max 42)
  if (params.won) {
    coins += 55;
    if (params.elapsedSec < 36) coins += 30;
    else if (params.elapsedSec < 48) coins += 15;
  }
  return Math.max(8, coins);
}

export function formatIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isYesterday(prevIso: string, todayIso: string): boolean {
  if (!prevIso || !todayIso) return false;
  const prev = Date.parse(`${prevIso}T00:00:00Z`);
  const today = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(prev) || Number.isNaN(today)) return false;
  const diffDays = Math.round((today - prev) / (1000 * 60 * 60 * 24));
  return diffDays === 1;
}

export function canClaimDaily(profile: PlayerProfile, todayIso: string = formatIsoDate()): boolean {
  return profile.lastDailyClaimDate !== todayIso;
}

export function getNextDailyReward(
  profile: PlayerProfile,
  todayIso: string = formatIsoDate(),
): { streakDay: number; amount: number; available: boolean } {
  const available = canClaimDaily(profile, todayIso);
  if (!available) {
    const currentDay = Math.max(1, Math.min(7, profile.dailyStreak));
    return { streakDay: currentDay, amount: DAILY_REWARD_COINS[currentDay - 1], available: false };
  }
  const continues = isYesterday(profile.lastDailyClaimDate, todayIso);
  const nextStreak = continues ? (profile.dailyStreak >= 7 ? 1 : profile.dailyStreak + 1) : 1;
  return {
    streakDay: nextStreak,
    amount: DAILY_REWARD_COINS[nextStreak - 1],
    available: true,
  };
}

export function claimDailyReward(
  profile: PlayerProfile,
  todayIso: string = formatIsoDate(),
): { profile: PlayerProfile; reward: number; claimed: boolean } {
  const info = getNextDailyReward(profile, todayIso);
  if (!info.available) {
    return { profile, reward: 0, claimed: false };
  }
  return {
    profile: {
      ...profile,
      coins: Math.min(999999, profile.coins + info.amount),
      dailyStreak: info.streakDay,
      lastDailyClaimDate: todayIso,
    },
    reward: info.amount,
    claimed: true,
  };
}

export function purchaseSkin(
  profile: PlayerProfile,
  skinId: FlashlightSkinId,
): { profile: PlayerProfile; ok: boolean; reason?: string } {
  const skin = FLASHLIGHT_SKINS.find((s) => s.id === skinId);
  if (!skin) return { profile, ok: false, reason: 'Skin tidak ditemukan' };
  if (profile.ownedSkins.includes(skinId)) {
    return { profile: { ...profile, equippedSkinId: skinId }, ok: true };
  }
  if (profile.coins < skin.priceCoins) {
    return { profile, ok: false, reason: 'Koin tidak cukup' };
  }
  return {
    profile: {
      ...profile,
      coins: profile.coins - skin.priceCoins,
      ownedSkins: [...profile.ownedSkins, skinId],
      equippedSkinId: skinId,
    },
    ok: true,
  };
}

export function purchaseUpgrade(
  profile: PlayerProfile,
  type: 'flashlight' | 'stamina',
): { profile: PlayerProfile; ok: boolean; reason?: string } {
  const currentLevel = type === 'flashlight' ? profile.flashlightLevel : profile.staminaLevel;
  const cost = getUpgradeCost(type, currentLevel);
  if (cost === null) return { profile, ok: false, reason: 'Sudah level maksimal' };
  if (profile.coins < cost) return { profile, ok: false, reason: 'Koin tidak cukup' };
  return {
    profile: {
      ...profile,
      coins: profile.coins - cost,
      flashlightLevel: type === 'flashlight' ? currentLevel + 1 : profile.flashlightLevel,
      staminaLevel: type === 'stamina' ? currentLevel + 1 : profile.staminaLevel,
    },
    ok: true,
  };
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'Pemain')
    .replace(/[^\p{L}\p{N}\s._-]/gu, '')
    .trim()
    .slice(0, 28);
  return cleaned.length > 0 ? cleaned : 'Pemain';
}

export function mergeProfiles(local: PlayerProfile, cloud: PlayerProfile): PlayerProfile {
  const ownedSet = new Set<FlashlightSkinId>([...local.ownedSkins, ...cloud.ownedSkins]);
  const ownedSkins = Array.from(ownedSet).slice(0, 5);
  const bestTimeSec =
    local.bestTimeSec === null
      ? cloud.bestTimeSec
      : cloud.bestTimeSec === null
        ? local.bestTimeSec
        : Math.min(local.bestTimeSec, cloud.bestTimeSec);

  const lastDailyClaimDate =
    local.lastDailyClaimDate >= cloud.lastDailyClaimDate ? local.lastDailyClaimDate : cloud.lastDailyClaimDate;

  return {
    coins: Math.max(local.coins, cloud.coins),
    ownedSkins,
    equippedSkinId: ownedSkins.includes(cloud.equippedSkinId) ? cloud.equippedSkinId : local.equippedSkinId,
    flashlightLevel: Math.max(local.flashlightLevel, cloud.flashlightLevel),
    staminaLevel: Math.max(local.staminaLevel, cloud.staminaLevel),
    dailyStreak:
      local.lastDailyClaimDate === cloud.lastDailyClaimDate
        ? Math.max(local.dailyStreak, cloud.dailyStreak)
        : local.lastDailyClaimDate > cloud.lastDailyClaimDate
          ? local.dailyStreak
          : cloud.dailyStreak,
    lastDailyClaimDate,
    bestTimeSec,
    totalRuns: Math.max(local.totalRuns, cloud.totalRuns),
  };
}
