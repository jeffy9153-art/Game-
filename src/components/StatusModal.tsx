import React from 'react';
import { Coins, LogIn, Play, RotateCcw, Trophy } from 'lucide-react';
import { DEFAULT_CONFIG, HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  lastRunCoins: number;
  doubledThisRun: boolean;
  adBusy: boolean;
  isSignedIn: boolean;
  leaderboardStatus: string | null;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onReviveAd: () => void;
  onDoubleCoinsAd: () => void;
  onSignInForLeaderboard: () => void;
  onOpenLeaderboard: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  hud,
  lastRunCoins,
  doubledThisRun,
  adBusy,
  isSignedIn,
  leaderboardStatus,
  onResume,
  onRestart,
  onTitle,
  onReviveAd,
  onDoubleCoinsAd,
  onSignInForLeaderboard,
  onOpenLeaderboard,
}) => {
  const isPause = hud.phase === 'paused';
  const isVictory = hud.phase === 'victory';
  const isGameOver = hud.phase === 'gameover';

  if (!isPause && !isVictory && !isGameOver) return null;

  const traveledM = Math.min(DEFAULT_CONFIG.roadLength, Math.max(0, DEFAULT_CONFIG.roadLength - hud.distanceRemaining));
  const showRewardStrip = (isVictory || isGameOver) && lastRunCoins > 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-5"
      style={{
        background: isVictory
          ? 'rgba(14, 18, 22, 0.8)'
          : isGameOver
            ? 'rgba(20, 4, 6, 0.86)'
            : 'rgba(7, 12, 20, 0.8)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full max-w-md max-h-[92vh] overflow-y-auto border px-6 py-6 sm:px-8 sm:py-7 shadow-[0_24px_64px_rgba(0,0,0,0.88)] text-center ${
          isVictory
            ? 'bg-[#121921] border-[#d9a24b]/60'
            : isGameOver
              ? 'bg-[#180c0e] border-[#9e2424]/75'
              : 'bg-[#0d1520] border-[#475569]/75'
        }`}
      >
        <div
          className={`text-xs font-bold tracking-[0.26em] uppercase mb-2 ${
            isVictory ? 'text-[#f2b35c]' : isGameOver ? 'text-[#ff5a4f]' : 'text-[#94a3b8]'
          }`}
        >
          {isVictory ? 'Rumah Aman Tercapai' : isGameOver ? 'Game Over' : 'Permainan Dijeda'}
        </div>

        <h2
          className="text-3xl sm:text-4xl font-black tracking-[0.12em] uppercase text-[#f4efe6] mb-3"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          {isVictory ? 'SELAMAT!' : isGameOver ? 'TERTANGKAP' : 'JEDA'}
        </h2>

        <p className="text-sm text-[#cbd5e1]/85 mb-5 leading-relaxed">
          {isVictory
            ? 'Kamu berhasil lolos dari kejaran Pocong dan tiba di rumah aman sebelum tengah malam berlalu.'
            : isGameOver
              ? hud.caughtReason ?? 'Pocong berhasil mengejarmu di kegelapan jalan desa.'
              : 'Ambil napas sejenak. Pocong masih menunggu di kegelapan belakangmu.'}
        </p>

        {/* Compact tabular-nums Stat Tiles */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-[#070c14]/85 border border-[#334155]/70 py-3 px-2">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#94a3b8]">Waktu</div>
            <div className="text-xl font-bold text-[#f1f5f9] tabular-nums mt-0.5">{hud.elapsedSec.toFixed(1)}s</div>
          </div>
          <div className="bg-[#070c14]/85 border border-[#334155]/70 py-3 px-2">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#94a3b8]">
              {isVictory ? 'Rekor Terbaik' : 'Jarak Ditempuh'}
            </div>
            <div className="text-xl font-bold text-[#f1f5f9] tabular-nums mt-0.5">
              {isVictory
                ? hud.bestTimeSec !== null
                  ? `${hud.bestTimeSec.toFixed(1)}s`
                  : `${hud.elapsedSec.toFixed(1)}s`
                : `${traveledM}m`}
            </div>
          </div>
        </div>

        {/* Run Coin Reward Strip */}
        {showRewardStrip && (
          <div className="flex items-center justify-between px-4 py-2.5 mb-4 bg-[#1c170f] border border-[#d9a24b]/50 text-sm">
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#e8d2a6] font-semibold">
              {doubledThisRun ? 'Koin Lari (2×)' : 'Koin Lari'}
            </span>
            <span className="flex items-center gap-1.5 font-black text-[#f2b35c] tabular-nums">
              <Coins className="w-4 h-4" />
              <span>+{doubledThisRun ? lastRunCoins * 2 : lastRunCoins}</span>
            </span>
          </div>
        )}

        {/* Leaderboard feedback on victory */}
        {isVictory && (
          <div className="mb-4 px-3 py-2.5 bg-[#070c14]/80 border border-[#334155]/70 text-xs text-[#cbd5e1] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-left min-w-0">
              <Trophy className="w-4 h-4 text-[#f2b35c] shrink-0" />
              <span className="truncate">
                {leaderboardStatus ??
                  (isSignedIn
                    ? 'Tersinkron ke Leaderboard Global'
                    : 'Masuk Google untuk Leaderboard')}
              </span>
            </div>
            {isSignedIn ? (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="shrink-0 min-h-[36px] px-2.5 bg-[#1d3557] hover:bg-[#274775] border border-[#64748b]/70 text-[10px] font-bold uppercase tracking-[0.12em] text-[#f1f5f9] cursor-pointer"
              >
                Lihat
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInForLeaderboard}
                className="shrink-0 min-h-[36px] px-2.5 flex items-center gap-1 bg-[#b87d2e] hover:bg-[#d19036] border border-[#f4c772]/60 text-[10px] font-bold uppercase tracking-[0.12em] text-[#090d12] cursor-pointer"
              >
                <LogIn className="w-3 h-3" />
                <span>Masuk</span>
              </button>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {/* Revive 1x Rewarded Ad CTA on Game Over */}
          {isGameOver && hud.canRevive && (
            <button
              type="button"
              disabled={adBusy}
              onClick={onReviveAd}
              data-testid="revive-ad-btn"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-[#b87d2e] hover:bg-[#d19036] text-[#090d12] font-bold tracking-[0.16em] uppercase text-xs sm:text-sm border border-[#f4c772]/70 cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Bangkit Lagi (Iklan)</span>
            </button>
          )}

          {/* Double Coins Rewarded Ad CTA */}
          {showRewardStrip && !doubledThisRun && (
            <button
              type="button"
              disabled={adBusy}
              onClick={onDoubleCoinsAd}
              data-testid="double-coins-ad-btn"
              className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#16283e] hover:bg-[#1f3754] border border-[#d9a24b]/55 text-[#f4efe6] font-bold tracking-[0.14em] uppercase text-xs cursor-pointer disabled:opacity-60 tabular-nums"
            >
              <Play className="w-3.5 h-3.5 text-[#f2b35c]" />
              <span>Gandakan Koin (+{lastRunCoins} · Iklan)</span>
            </button>
          )}

          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full min-h-[46px] py-3 bg-[#1d3557] hover:bg-[#274775] text-[#f1f5f9] font-bold tracking-[0.2em] uppercase text-sm border border-[#64748b]/60 cursor-pointer"
            >
              Lanjutkan
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className={`w-full min-h-[46px] py-3.5 font-bold tracking-[0.2em] uppercase text-sm border cursor-pointer ${
                isVictory
                  ? 'bg-[#b87d2e] hover:bg-[#d19036] text-[#090d12] border-[#f4c772]/60'
                  : 'bg-[#9e1e1e] hover:bg-[#b92525] text-[#f4efe6] border-[#e06d6d]/50'
              }`}
            >
              {isVictory ? 'Main Lagi' : 'Ulangi'}
            </button>
          )}

          {isPause && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full min-h-[44px] py-2.5 bg-[#15202e] hover:bg-[#1e2e42] text-[#cbd5e1] font-semibold tracking-[0.18em] uppercase text-xs border border-[#334155]/80 cursor-pointer"
            >
              Mulai Ulang
            </button>
          )}

          <button
            type="button"
            onClick={onTitle}
            className="w-full min-h-[44px] py-2.5 bg-transparent hover:bg-white/5 text-[#94a3b8] hover:text-[#e2e8f0] font-semibold tracking-[0.18em] uppercase text-xs border border-[#334155]/60 cursor-pointer"
          >
            Kembali ke Judul
          </button>
        </div>
      </div>
    </div>
  );
};
