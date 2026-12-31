import React from 'react';
import { Calendar, Coins, LogIn, ShoppingBag, Trophy, User } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  bestTimeSec: number | null;
  bestDistanceM: number;
  coins: number;
  dailyAvailable: boolean;
  dailyRewardAmount: number;
  signedInName: string | null;
  authBusy: boolean;
  onOpenShop: () => void;
  onOpenDaily: () => void;
  onOpenLeaderboard: () => void;
  onSignIn: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  bestTimeSec,
  bestDistanceM,
  coins,
  dailyAvailable,
  dailyRewardAmount,
  signedInName,
  authBusy,
  onOpenShop,
  onOpenDaily,
  onOpenLeaderboard,
  onSignIn,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none px-4 py-5 sm:px-10 sm:py-8">
      {/* Subtle dark-blue top/left vignette scrim so SVG title pops cleanly against live 3D village road */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(7,12,20,0.08) 0%, rgba(7,12,20,0.62) 68%, rgba(5,9,15,0.92) 100%)',
        }}
      />

      {/* Top row: Account & Coins tucked cleanly in top-right */}
      <div className="flex items-center justify-end gap-2 sm:gap-2.5 pointer-events-auto">
        <button
          type="button"
          onClick={onOpenShop}
          data-testid="title-coins-btn"
          className="min-h-[44px] px-3 sm:px-3.5 flex items-center gap-1.5 bg-[#0a111c]/90 hover:bg-[#132032] border border-[#d9a24b]/60 text-[#f2b35c] text-xs sm:text-sm font-bold tabular-nums shadow-[0_6px_20px_rgba(0,0,0,0.6)] cursor-pointer"
          aria-label="Koin pemain, buka toko"
        >
          <Coins className="w-4 h-4 shrink-0" />
          <span>{coins.toLocaleString('id-ID')}</span>
        </button>

        {signedInName ? (
          <button
            type="button"
            onClick={onOpenLeaderboard}
            data-testid="title-account-btn"
            className="min-h-[44px] px-3 flex items-center gap-1.5 bg-[#0a111c]/90 hover:bg-[#132032] border border-[#475569]/70 text-[#e2e8f0] text-xs font-semibold max-w-[140px] sm:max-w-[180px] shadow-[0_6px_20px_rgba(0,0,0,0.6)] cursor-pointer"
          >
            <User className="w-3.5 h-3.5 shrink-0 text-[#cbd5e1]" />
            <span className="truncate">{signedInName}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={onSignIn}
            data-testid="title-signin-btn"
            className="min-h-[44px] px-3 sm:px-3.5 flex items-center gap-1.5 bg-[#0a111c]/90 hover:bg-[#132032] border border-[#475569]/75 text-[#e2e8f0] text-xs font-bold uppercase tracking-[0.12em] shadow-[0_6px_20px_rgba(0,0,0,0.6)] cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0 text-[#f2b35c]" />
            <span>Masuk</span>
          </button>
        )}
      </div>

      {/* Main Title & Actions */}
      <div className="flex flex-col items-center sm:items-start max-w-2xl my-auto">
        <svg
          viewBox="0 0 690 156"
          className="w-[320px] sm:w-[500px] md:w-[580px] h-auto drop-shadow-[0_6px_22px_rgba(0,0,0,0.95)]"
          role="img"
          aria-label="Kejaran Pocong: Jalan Terakhir"
        >
          {/* Minimalist Pocong tied-shroud crest silhouette */}
          <g transform="translate(8, 12)">
            <path
              d="M28 4 C22 14, 18 22, 23 30 C12 38, 10 56, 16 74 C12 88, 11 106, 18 122 L38 122 C45 106, 44 88, 40 74 C46 56, 44 38, 33 30 C38 22, 34 14, 28 4 Z"
              fill="#d4cfc2"
              stroke="#0a0e14"
              strokeWidth="2.5"
              opacity="0.92"
            />
            <line x1="20" y1="30" x2="36" y2="30" stroke="#5c3a28" strokeWidth="3" />
            <line x1="16" y1="74" x2="40" y2="74" stroke="#5c3a28" strokeWidth="3" />
            <line x1="18" y1="112" x2="38" y2="112" stroke="#5c3a28" strokeWidth="3" />
            <ellipse cx="28" cy="48" rx="7" ry="9" fill="#181c1a" />
            <circle cx="25.5" cy="47" r="1.8" fill="#ff3322" />
            <circle cx="30.5" cy="47" r="1.8" fill="#ff3322" />
          </g>

          {/* Main Display Title */}
          <text
            x="72"
            y="68"
            fill="#e8e4da"
            stroke="#05080d"
            strokeWidth="6"
            paintOrder="stroke fill"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="900"
            fontSize="49"
            letterSpacing="3"
          >
            KEJARAN POCONG
          </text>

          {/* Thin blood-crimson divider line */}
          <line x1="74" y1="88" x2="656" y2="88" stroke="#9e2424" strokeWidth="2.5" />
          <circle cx="74" cy="88" r="3" fill="#c93838" />

          {/* Subtitle */}
          <text
            x="75"
            y="124"
            fill="#cbd5e1"
            stroke="#05080d"
            strokeWidth="4"
            paintOrder="stroke fill"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="24"
            letterSpacing="10"
          >
            JALAN TERAKHIR
          </text>
        </svg>

        {/* Primary CTA & Secondary Navigation */}
        <div className="mt-6 sm:mt-8 sm:ml-[74px] flex flex-col items-center sm:items-start gap-3 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="group relative min-h-[50px] px-9 py-3.5 bg-[#9e1e1e] hover:bg-[#b92525] active:bg-[#7d1515] text-[#f4efe6] font-bold tracking-[0.22em] text-base sm:text-lg uppercase border border-[#e06d6d]/50 shadow-[0_8px_28px_rgba(0,0,0,0.75)] transition-colors cursor-pointer"
          >
            Mulai Lari
          </button>

          {/* Secondary Retention & Shop Actions */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <button
              type="button"
              data-testid="open-shop-btn"
              onClick={onOpenShop}
              className="min-h-[44px] px-2.5 sm:px-4 flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0a111c]/90 hover:bg-[#132032] border border-[#475569]/75 text-[#f1f5f9] text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] shadow-[0_6px_18px_rgba(0,0,0,0.55)] cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#f2b35c]" />
              <span>Toko</span>
            </button>

            <button
              type="button"
              data-testid="open-daily-btn"
              onClick={onOpenDaily}
              className={`min-h-[44px] px-2.5 sm:px-4 flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] shadow-[0_6px_18px_rgba(0,0,0,0.55)] border cursor-pointer tabular-nums whitespace-nowrap ${
                dailyAvailable
                  ? 'bg-[#231b11]/95 hover:bg-[#312516] border-[#f2b35c]/80 text-[#fef3c7]'
                  : 'bg-[#0a111c]/90 hover:bg-[#132032] border-[#475569]/75 text-[#cbd5e1]'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${dailyAvailable ? 'text-[#f2b35c]' : 'text-[#94a3b8]'}`} />
              <span>{dailyAvailable ? `Harian +${dailyRewardAmount}` : 'Harian'}</span>
            </button>

            <button
              type="button"
              data-testid="open-leaderboard-btn"
              onClick={onOpenLeaderboard}
              className="min-h-[44px] px-2.5 sm:px-4 flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0a111c]/90 hover:bg-[#132032] border border-[#475569]/75 text-[#f1f5f9] text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] shadow-[0_6px_18px_rgba(0,0,0,0.55)] cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#f2b35c]" />
              <span>Peringkat</span>
            </button>
          </div>

          {(bestTimeSec !== null || bestDistanceM > 0) && (
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#94a3b8] hud-text-shadow tabular-nums">
              {bestTimeSec !== null
                ? `Rekor Lolos: ${bestTimeSec.toFixed(1)}s`
                : `Jarak Terbaik: ${bestDistanceM}m`}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Safe Margin: Single flat borderless control-hint line */}
      <div className="w-full text-center text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#94a3b8]/90 hud-text-shadow">
        WASD / Joystick Gerak &middot; Shift / Lari &middot; F Senter &middot; B / Tahan Belakang &middot; Drag Lihat
      </div>
    </div>
  );
};
