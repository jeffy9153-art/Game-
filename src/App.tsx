import { onAuthStateChanged, User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DailyRewardModal } from './components/DailyRewardModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { RewardedAdModal } from './components/RewardedAdModal';
import { ShopModal } from './components/ShopModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { KejaranPocongEngine } from './game/engine';
import {
  calculateRunCoins,
  claimDailyReward,
  computeEffectiveUpgrades,
  FlashlightSkinId,
  FREE_AD_COINS_REWARD,
  getNextDailyReward,
  LeaderboardEntry,
  mergeProfiles,
  PlayerProfile,
  purchaseSkin,
  purchaseUpgrade,
  sanitizeDisplayName,
} from './game/progression';
import { DEFAULT_CONFIG, HudSnapshot } from './game/types';
import { AdPlacement, requestRewardedAd } from './services/adAdapter';
import {
  auth,
  fetchGlobalLeaderboard,
  loadCloudUserProfile,
  saveCloudUserProfile,
  signInWithGoogle,
  signOutPlayer,
  submitLeaderboardRecord,
  testFirestoreConnection,
} from './services/firebase';
import { loadLocalProfile, saveLocalProfile } from './services/storage';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  distanceRemaining: DEFAULT_CONFIG.roadLength - 4,
  progressPct: 0,
  stamina: 100,
  exhausted: false,
  flashlightOn: true,
  isSprinting: false,
  pocongDistance: 20,
  threatLevel: 0,
  lookingBack: false,
  muted: false,
  elapsedSec: 0,
  bestTimeSec: null,
  bestDistanceM: 0,
  scareActive: false,
  scareKind: null,
  inPothole: false,
  jumpscareCount: 0,
  caughtReason: null,
  canRevive: true,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KejaranPocongEngine | null>(null);

  // Direct DOM refs updated inside the 60Hz loop without re-rendering React
  const staminaFillRef = useRef<HTMLDivElement | null>(null);
  const staminaGhostRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadLocalProfile());
  const profileRef = useRef<PlayerProfile>(profile);
  profileRef.current = profile;

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = currentUser;

  const [authBusy, setAuthBusy] = useState(false);

  // Modal states
  const [shopOpen, setShopOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  // Notices & run reward state
  const [dailyNotice, setDailyNotice] = useState<string | null>(null);
  const [shopAdNotice, setShopAdNotice] = useState<string | null>(null);
  const [lastRunCoins, setLastRunCoins] = useState(0);
  const [doubledThisRun, setDoubledThisRun] = useState(false);
  const preReviveCoinsGrantedRef = useRef(0);
  const [leaderboardStatus, setLeaderboardStatus] = useState<string | null>(null);

  // Leaderboard data state
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  // Rewarded ad preview slot state
  const [adBusy, setAdBusy] = useState(false);
  const [adPreviewPlacement, setAdPreviewPlacement] = useState<AdPlacement | null>(null);
  const adResolverRef = useRef<((rewarded: boolean) => void) | null>(null);

  const persistProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    profileRef.current = next;
    saveLocalProfile(next);
    const activeUser = userRef.current;
    if (activeUser) {
      saveCloudUserProfile(activeUser.uid, next).catch(() => {
        // Error already logged inside firebase service; local copy stays intact
      });
    }
  }, []);

  // Push equipped skin & upgrade stats into the live 3D engine
  useEffect(() => {
    engineRef.current?.applyUpgrades(computeEffectiveUpgrades(profile));
  }, [profile]);

  // Firestore startup connectivity check & Google Auth listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      userRef.current = user;
      if (!user) return;
      try {
        const cloud = await loadCloudUserProfile(user.uid);
        const merged = cloud ? mergeProfiles(profileRef.current, cloud) : profileRef.current;
        setProfile(merged);
        profileRef.current = merged;
        saveLocalProfile(merged);
        await saveCloudUserProfile(user.uid, merged);

        // If player already has a valid local best time, sync it once to leaderboard
        if (merged.bestTimeSec !== null && merged.bestTimeSec >= 18) {
          await submitLeaderboardRecord({
            uid: user.uid,
            displayName: sanitizeDisplayName(user.displayName),
            clearTimeSec: merged.bestTimeSec,
            equippedSkinId: merged.equippedSkinId,
          });
        }
      } catch {
        // Keep local guest profile intact if network/rules fail transiently
      }
    });
    return () => unsub();
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    try {
      const entries = await fetchGlobalLeaderboard();
      setLeaderboardEntries(entries);
    } catch {
      setLeaderboardError('Gagal memuat leaderboard global. Periksa koneksi lalu coba lagi.');
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const openLeaderboard = useCallback(() => {
    setLeaderboardOpen(true);
    refreshLeaderboard();
  }, [refreshLeaderboard]);

  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      // User may close popup; stay safely in guest mode
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutPlayer();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const triggerRewardedAd = useCallback(
    async (placement: AdPlacement) => {
      if (adBusy) return false;
      setAdBusy(true);
      try {
        const res = await requestRewardedAd(placement, (previewPlacement) => {
          return new Promise<boolean>((resolve) => {
            adResolverRef.current = resolve;
            setAdPreviewPlacement(previewPlacement);
          });
        });
        return res.rewarded;
      } finally {
        setAdBusy(false);
      }
    },
    [adBusy],
  );

  const handleAdPreviewComplete = useCallback((rewarded: boolean) => {
    setAdPreviewPlacement(null);
    const resolve = adResolverRef.current;
    adResolverRef.current = null;
    resolve?.(rewarded);
  }, []);

  const handleStartFreshRun = useCallback(() => {
    preReviveCoinsGrantedRef.current = 0;
    setLastRunCoins(0);
    setDoubledThisRun(false);
    setLeaderboardStatus(null);
    setShopOpen(false);
    setDailyOpen(false);
    setLeaderboardOpen(false);
    engineRef.current?.startRun();
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';

    const engine = new KejaranPocongEngine(
      mount,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onFastMeters: (stamina, ghostStamina, exhausted, threat) => {
          if (staminaFillRef.current) {
            staminaFillRef.current.style.width = `${stamina}%`;
            staminaFillRef.current.style.backgroundColor = exhausted ? '#c92a2a' : '#d8e4f0';
          }
          if (staminaGhostRef.current) {
            staminaGhostRef.current.style.width = `${ghostStamina}%`;
          }
          if (vignetteRef.current) {
            vignetteRef.current.style.opacity = `${(threat * threat * 0.85).toFixed(3)}`;
          }
        },
        onRunEnded: ({ won, elapsedSec, distanceTraveledM }) => {
          const totalRunCoins = calculateRunCoins({ distanceTraveledM, won, elapsedSec });
          const deltaCoins = Math.max(0, totalRunCoins - preReviveCoinsGrantedRef.current);
          preReviveCoinsGrantedRef.current = totalRunCoins;

          setLastRunCoins(totalRunCoins);
          setDoubledThisRun(false);

          const prev = profileRef.current;
          const nextBest =
            won && elapsedSec >= 18
              ? prev.bestTimeSec === null
                ? Math.round(elapsedSec * 10) / 10
                : Math.min(prev.bestTimeSec, Math.round(elapsedSec * 10) / 10)
              : prev.bestTimeSec;

          const updated: PlayerProfile = {
            ...prev,
            coins: Math.min(999999, prev.coins + deltaCoins),
            bestTimeSec: nextBest,
            totalRuns: prev.totalRuns + 1,
          };
          persistProfile(updated);

          if (won) {
            const activeUser = userRef.current;
            if (activeUser && elapsedSec >= 18) {
              setLeaderboardStatus('Menyimpan ke Leaderboard...');
              submitLeaderboardRecord({
                uid: activeUser.uid,
                displayName: sanitizeDisplayName(activeUser.displayName),
                clearTimeSec: elapsedSec,
                equippedSkinId: updated.equippedSkinId,
              })
                .then((improved) => {
                  setLeaderboardStatus(
                    improved ? 'Rekor baru di Leaderboard Global!' : 'Tersimpan di Leaderboard Global',
                  );
                })
                .catch(() => {
                  setLeaderboardStatus('Gagal sinkron leaderboard saat ini');
                });
            } else {
              setLeaderboardStatus(null);
            }
          }
        },
      },
      autoStart,
    );

    engineRef.current = engine;
    engine.applyUpgrades(computeEffectiveUpgrades(profileRef.current));

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [persistProfile]);

  const handleSelectOrBuySkin = useCallback(
    (skinId: FlashlightSkinId) => {
      const result = purchaseSkin(profileRef.current, skinId);
      if (!result.ok) return;
      persistProfile(result.profile);
      engineRef.current?.playCoinSfx();
      setShopAdNotice(null);
    },
    [persistProfile],
  );

  const handleBuyUpgrade = useCallback(
    (type: 'flashlight' | 'stamina') => {
      const result = purchaseUpgrade(profileRef.current, type);
      if (!result.ok) return;
      persistProfile(result.profile);
      engineRef.current?.playCoinSfx();
      setShopAdNotice(null);
    },
    [persistProfile],
  );

  const handleClaimDaily = useCallback(() => {
    const result = claimDailyReward(profileRef.current);
    if (!result.claimed) return;
    persistProfile(result.profile);
    engineRef.current?.playCoinSfx();
    setDailyNotice(`+${result.reward} koin berhasil ditambahkan!`);
  }, [persistProfile]);

  const handleWatchFreeCoinsAd = useCallback(async () => {
    setShopAdNotice(null);
    const rewarded = await triggerRewardedAd('free_coins');
    if (rewarded) {
      const next: PlayerProfile = {
        ...profileRef.current,
        coins: Math.min(999999, profileRef.current.coins + FREE_AD_COINS_REWARD),
      };
      persistProfile(next);
      engineRef.current?.playCoinSfx();
      setShopAdNotice(`+${FREE_AD_COINS_REWARD} koin berhasil ditambahkan!`);
    }
  }, [persistProfile, triggerRewardedAd]);

  const handleDoubleCoinsAd = useCallback(async () => {
    if (doubledThisRun || lastRunCoins <= 0) return;
    const rewarded = await triggerRewardedAd('double_coins');
    if (rewarded) {
      const next: PlayerProfile = {
        ...profileRef.current,
        coins: Math.min(999999, profileRef.current.coins + lastRunCoins),
      };
      persistProfile(next);
      setDoubledThisRun(true);
      engineRef.current?.playCoinSfx();
    }
  }, [doubledThisRun, lastRunCoins, persistProfile, triggerRewardedAd]);

  const handleReviveAd = useCallback(async () => {
    if (!hud.canRevive) return;
    const rewarded = await triggerRewardedAd('revive');
    if (rewarded) {
      engineRef.current?.reviveRun();
    }
  }, [hud.canRevive, triggerRewardedAd]);

  const dailyInfo = getNextDailyReward(profile);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#070c14]">
      {/* Isolated WebGL canvas host — never re-rendered by HUD state changes */}
      <div
        ref={mountRef}
        data-testid="game-canvas-host"
        className="fixed inset-0 w-full h-full overflow-hidden"
      />

      {hud.phase === 'title' && (
        <TitleScreen
          onStart={handleStartFreshRun}
          bestTimeSec={profile.bestTimeSec ?? hud.bestTimeSec}
          bestDistanceM={hud.bestDistanceM}
          coins={profile.coins}
          dailyAvailable={dailyInfo.available}
          dailyRewardAmount={dailyInfo.amount}
          signedInName={currentUser ? sanitizeDisplayName(currentUser.displayName) : null}
          authBusy={authBusy}
          onOpenShop={() => {
            setShopAdNotice(null);
            setShopOpen(true);
          }}
          onOpenDaily={() => {
            setDailyNotice(null);
            setDailyOpen(true);
          }}
          onOpenLeaderboard={openLeaderboard}
          onSignIn={handleSignIn}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'jumpscare') && (
        <GameHud
          hud={hud}
          staminaFillRef={staminaFillRef}
          staminaGhostRef={staminaGhostRef}
          vignetteRef={vignetteRef}
          onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
          onSprintChange={(held) => engineRef.current?.setSprintHeld(held)}
          onLookBackChange={(held) => engineRef.current?.setLookBackHeld(held)}
          onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.pause()}
          onRestart={handleStartFreshRun}
        />
      )}

      <StatusModal
        hud={hud}
        lastRunCoins={lastRunCoins}
        doubledThisRun={doubledThisRun}
        adBusy={adBusy}
        isSignedIn={currentUser !== null}
        leaderboardStatus={leaderboardStatus}
        onResume={() => engineRef.current?.resume()}
        onRestart={handleStartFreshRun}
        onTitle={() => engineRef.current?.returnToTitle()}
        onReviveAd={handleReviveAd}
        onDoubleCoinsAd={handleDoubleCoinsAd}
        onSignInForLeaderboard={handleSignIn}
        onOpenLeaderboard={openLeaderboard}
      />

      <ShopModal
        open={shopOpen}
        profile={profile}
        adBusy={adBusy}
        adNotice={shopAdNotice}
        onClose={() => setShopOpen(false)}
        onSelectOrBuySkin={handleSelectOrBuySkin}
        onBuyUpgrade={handleBuyUpgrade}
        onWatchFreeCoinsAd={handleWatchFreeCoinsAd}
      />

      <DailyRewardModal
        open={dailyOpen}
        profile={profile}
        claimedNotice={dailyNotice}
        onClose={() => setDailyOpen(false)}
        onClaim={handleClaimDaily}
      />

      <LeaderboardModal
        open={leaderboardOpen}
        entries={leaderboardEntries}
        loading={leaderboardLoading}
        error={leaderboardError}
        currentUid={currentUser?.uid ?? null}
        currentDisplayName={currentUser ? sanitizeDisplayName(currentUser.displayName) : null}
        bestTimeSec={profile.bestTimeSec ?? hud.bestTimeSec}
        authBusy={authBusy}
        onClose={() => setLeaderboardOpen(false)}
        onRefresh={refreshLeaderboard}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <RewardedAdModal
        placement={adPreviewPlacement}
        onComplete={handleAdPreviewComplete}
      />
    </main>
  );
}
