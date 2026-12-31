import React from 'react';
import { LogIn, LogOut, Trophy, X } from 'lucide-react';
import { getSkinById, LeaderboardEntry } from '../game/progression';

interface LeaderboardModalProps {
  open: boolean;
  entries: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  currentUid: string | null;
  currentDisplayName: string | null;
  bestTimeSec: number | null;
  authBusy: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  entries,
  loading,
  error,
  currentUid,
  currentDisplayName,
  bestTimeSec,
  authBusy,
  onClose,
  onRefresh,
  onSignIn,
  onSignOut,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ background: 'rgba(5, 9, 15, 0.86)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Leaderboard Global"
        className="w-full max-w-lg max-h-[88vh] flex flex-col bg-[#0d1520] border border-[#475569]/75 shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#334155]/70">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#f2b35c]" />
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-[#94a3b8] font-bold">
                20 Pelari Tercepat
              </div>
              <h2
                className="text-xl font-black tracking-[0.1em] uppercase text-[#f4efe6]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Leaderboard Global
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup leaderboard"
            className="w-11 h-11 flex items-center justify-center text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-white/5 border border-[#334155]/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account & Personal Best Bar */}
        <div className="px-5 py-3 bg-[#070c14]/90 border-b border-[#334155]/70 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#94a3b8]">
              {currentUid ? 'Terhubung dengan Google' : 'Mode Tamu (Lokal)'}
            </div>
            <div className="text-xs font-bold text-[#f1f5f9] truncate tabular-nums">
              {currentUid ? currentDisplayName || 'Pemain' : 'Masuk untuk simpan & masuk peringkat'}
              {bestTimeSec !== null ? ` · Terbaik ${bestTimeSec.toFixed(1)}s` : ''}
            </div>
          </div>

          {currentUid ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOut}
              className="shrink-0 min-h-[44px] px-3 flex items-center gap-1.5 bg-[#1a2433] hover:bg-[#243247] border border-[#475569]/70 text-[#cbd5e1] text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="shrink-0 min-h-[44px] px-3 flex items-center gap-1.5 bg-[#b87d2e] hover:bg-[#d19036] border border-[#f4c772]/60 text-[#090d12] text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk</span>
            </button>
          )}
        </div>

        {/* Entries */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {loading ? (
            <div className="py-12 text-center text-xs uppercase tracking-[0.2em] text-[#94a3b8]">
              Memuat peringkat global...
            </div>
          ) : error ? (
            <div className="py-10 text-center space-y-3">
              <div className="text-xs text-[#fca5a5] leading-relaxed">{error}</div>
              <button
                type="button"
                onClick={onRefresh}
                className="min-h-[44px] px-5 bg-[#1d3557] hover:bg-[#274775] border border-[#64748b]/70 text-[#f1f5f9] text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#94a3b8] leading-relaxed">
              Belum ada pelari yang lolos ke Rumah Aman.
              <br />
              Masuk dengan Google dan jadilah yang pertama di papan peringkat.
            </div>
          ) : (
            <div className="divide-y divide-[#334155]/50">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const skin = getSkinById(entry.equippedSkinId);
                const isMe = currentUid !== null && entry.uid === currentUid;
                return (
                  <div
                    key={entry.uid}
                    className={`flex items-center justify-between gap-3 py-3 px-2 ${
                      isMe ? 'bg-[#1a2738]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 text-center text-sm font-black tabular-nums ${
                          rank === 1
                            ? 'text-[#f2b35c]'
                            : rank === 2
                              ? 'text-[#e2e8f0]'
                              : rank === 3
                                ? 'text-[#d98c5f]'
                                : 'text-[#64748b]'
                        }`}
                      >
                        #{rank}
                      </span>
                      <span
                        className="w-3.5 h-3.5 shrink-0 border border-white/25"
                        style={{ backgroundColor: skin.swatchHex }}
                        title={skin.name}
                      />
                      <span className="text-sm font-semibold text-[#f1f5f9] truncate">
                        {entry.displayName}
                        {isMe ? ' (Kamu)' : ''}
                      </span>
                    </div>

                    <span className="text-sm font-black text-[#f2b35c] tabular-nums shrink-0">
                      {entry.clearTimeSec.toFixed(1)}s
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
