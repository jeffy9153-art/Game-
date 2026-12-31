import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRunCoins,
  canClaimDaily,
  claimDailyReward,
  computeEffectiveUpgrades,
  createDefaultProfile,
  mergeProfiles,
  purchaseSkin,
  purchaseUpgrade,
  sanitizeDisplayName,
} from './progression';

test('run coin calculation rewards distance and fast victory bonuses', () => {
  const failShort = calculateRunCoins({ distanceTraveledM: 20, won: false, elapsedSec: 12 });
  const failLong = calculateRunCoins({ distanceTraveledM: 180, won: false, elapsedSec: 38 });
  const winFast = calculateRunCoins({ distanceTraveledM: 210, won: true, elapsedSec: 32 });

  assert.ok(failShort >= 8);
  assert.ok(failLong > failShort);
  assert.ok(winFast > failLong + 50);
});

test('daily streak claims once per day, continues on next day, and resets after gap', () => {
  const p = createDefaultProfile();
  assert.equal(canClaimDaily(p, '2026-12-28'), true);

  const day1 = claimDailyReward(p, '2026-12-28');
  assert.equal(day1.claimed, true);
  assert.equal(day1.profile.dailyStreak, 1);
  assert.equal(canClaimDaily(day1.profile, '2026-12-28'), false);

  const duplicate = claimDailyReward(day1.profile, '2026-12-28');
  assert.equal(duplicate.claimed, false);

  const day2 = claimDailyReward(day1.profile, '2026-12-29');
  assert.equal(day2.claimed, true);
  assert.equal(day2.profile.dailyStreak, 2);
  assert.ok(day2.reward > day1.reward);

  const missedGap = claimDailyReward(day2.profile, '2026-12-31');
  assert.equal(missedGap.profile.dailyStreak, 1);
});

test('purchasing skins and upgrades validates coins and scales 3D flashlight/stamina stats', () => {
  let p = createDefaultProfile();
  const baseStats = computeEffectiveUpgrades(p);

  const denied = purchaseSkin(p, 'petromaks');
  assert.equal(denied.ok, false);

  p = { ...p, coins: 1000 };
  const boughtSkin = purchaseSkin(p, 'petromaks');
  assert.equal(boughtSkin.ok, true);
  assert.equal(boughtSkin.profile.equippedSkinId, 'petromaks');
  assert.ok(boughtSkin.profile.ownedSkins.includes('petromaks'));
  assert.equal(boughtSkin.profile.coins, 820);

  const upF = purchaseUpgrade(boughtSkin.profile, 'flashlight');
  assert.equal(upF.ok, true);
  const upS = purchaseUpgrade(upF.profile, 'stamina');
  assert.equal(upS.ok, true);

  const upgraded = computeEffectiveUpgrades(upS.profile);
  assert.ok(upgraded.flashlightDistance > baseStats.flashlightDistance);
  assert.ok(upgraded.staminaDrainRate < baseStats.staminaDrainRate);
  assert.ok(upgraded.staminaRegenRate > baseStats.staminaRegenRate);
  assert.equal(upgraded.flashlightColor, 0xffb347);
});

test('mergeProfiles preserves highest progress and owned skins safely', () => {
  const local = {
    ...createDefaultProfile(),
    coins: 200,
    ownedSkins: ['classic', 'petromaks'] as const,
    bestTimeSec: 45,
    flashlightLevel: 2,
  };
  const cloud = {
    ...createDefaultProfile(),
    coins: 350,
    ownedSkins: ['classic', 'tactical'] as const,
    bestTimeSec: 39,
    staminaLevel: 3,
  };
  const merged = mergeProfiles(
    { ...local, ownedSkins: [...local.ownedSkins] },
    { ...cloud, ownedSkins: [...cloud.ownedSkins] },
  );
  assert.equal(merged.coins, 350);
  assert.equal(merged.bestTimeSec, 39);
  assert.equal(merged.flashlightLevel, 2);
  assert.equal(merged.staminaLevel, 3);
  assert.ok(merged.ownedSkins.includes('petromaks'));
  assert.ok(merged.ownedSkins.includes('tactical'));
  assert.equal(sanitizeDisplayName('  <b>Raka!</b>  '), 'bRakab');
});
