import { createDefaultProfile, FlashlightSkinId, PlayerProfile } from '../game/progression';

const PROFILE_STORAGE_KEY = 'kejaran_pocong_profile_v1';
const LEGACY_BEST_TIME_KEY = 'kejaran_pocong_best_time_s';

export function loadLocalProfile(): PlayerProfile {
  const base = createDefaultProfile();
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<PlayerProfile>;
      const validSkins = Array.isArray(d.ownedSkins)
        ? (d.ownedSkins.filter((s) =>
            ['classic', 'petromaks', 'tactical', 'emerald', 'crimson'].includes(String(s)),
          ) as FlashlightSkinId[])
        : ['classic' as FlashlightSkinId];
      return {
        coins: typeof d.coins === 'number' ? Math.max(0, Math.min(999999, Math.round(d.coins))) : 0,
        ownedSkins: validSkins.length > 0 ? validSkins.slice(0, 5) : ['classic'],
        equippedSkinId:
          d.equippedSkinId &&
          ['classic', 'petromaks', 'tactical', 'emerald', 'crimson'].includes(d.equippedSkinId)
            ? d.equippedSkinId
            : 'classic',
        flashlightLevel:
          typeof d.flashlightLevel === 'number' ? Math.max(1, Math.min(4, Math.round(d.flashlightLevel))) : 1,
        staminaLevel:
          typeof d.staminaLevel === 'number' ? Math.max(1, Math.min(4, Math.round(d.staminaLevel))) : 1,
        dailyStreak: typeof d.dailyStreak === 'number' ? Math.max(0, Math.min(7, Math.round(d.dailyStreak))) : 0,
        lastDailyClaimDate: typeof d.lastDailyClaimDate === 'string' ? d.lastDailyClaimDate.slice(0, 10) : '',
        bestTimeSec: typeof d.bestTimeSec === 'number' && d.bestTimeSec >= 18 ? d.bestTimeSec : null,
        totalRuns: typeof d.totalRuns === 'number' ? Math.max(0, Math.round(d.totalRuns)) : 0,
      };
    }

    // Migrate legacy best time if present
    const legacy = localStorage.getItem(LEGACY_BEST_TIME_KEY);
    if (legacy) {
      const parsed = parseFloat(legacy);
      if (!Number.isNaN(parsed) && parsed >= 18) {
        base.bestTimeSec = parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return base;
}

export function saveLocalProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}
