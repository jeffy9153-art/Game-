import React from 'react';
import { Calendar, Check, Coins, X } from 'lucide-react';
import { DAILY_REWARD_COINS, getNextDailyReward, PlayerProfile } from '../game/progression';

interface DailyRewardModalProps {
  open: boolean;
  profile: PlayerProfile;
  claimedNotice: string | null;
  onClose: () => void;
  onClaim: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  open,
  profile,
  claimedNotice,
  onClose,
  onClaim,
}) => {
  if (!open) return null;

  const rewardInfo = getNextDailyReward(profile);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ background: 'rgba(5, 9, 15, 0.86)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hadiah Harian"
        className="w-full max-w-md bg-[#0d1520] border border-[#d9a24b]/60 shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#334155]/70">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#f2b35c]" />
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-[#d9a24b] font-bold">
                Bonus Login 7 Hari
              </div>
              <h2
                className="text-xl font-black tracking-[0.1em] uppercase text-[#f4efe6]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Hadiah Harian
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup hadiah harian"
            className="w-11 h-11 flex items-center justify-center text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-white/5 border border-[#334155]/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 7-day grid */}
        <div className="p-5">
          <p className="text-xs text-[#cbd5e1]/80 mb-4 leading-relaxed">
            Kembali setiap hari untuk memperpanjang streak dan mengumpulkan koin lebih banyak bagi skin serta upgrade senter.
          </p>

          <div className="grid grid-cols-4 gap-2.5">
            {DAILY_REWARD_COINS.map((amount, idx) => {
              const day = idx + 1;
              const isClaimed = rewardInfo.available
                ? day < rewardInfo.streakDay
                : day <= rewardInfo.streakDay;
              const isTodayTarget = rewardInfo.available && day === rewardInfo.streakDay;
              const isDaySeven = day === 7;

              return (
                <div
                  key={day}
                  className={`flex flex-col items-center justify-center py-3 px-2 border text-center ${
                    isDaySeven ? 'col-span-2' : ''
                  } ${
                    isTodayTarget
                      ? 'bg-[#2a2114] border-[#f2b35c] text-[#fef3c7]'
                      : isClaimed
                        ? 'bg-[#17261c] border-[#78b887]/55 text-[#a7dfba]'
                        : 'bg-[#070c14]/80 border-[#334155]/70 text-[#94a3b8]'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em]">
                    Hari {day}
                  </div>
                  <div className="flex items-center gap-1 mt-1.5 text-sm font-black tabular-nums">
                    {isClaimed ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Coins className={`w-3.5 h-3.5 ${isTodayTarget ? 'text-[#f2b35c]' : ''}`} />
                    )}
                    <span>+{amount}</span>
                  </div>
                  {isTodayTarget && (
                    <div className="text-[9px] uppercase tracking-[0.14em] text-[#f2b35c] mt-1 font-bold">
                      Hari Ini
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {claimedNotice && (
            <div className="mt-4 py-2 px-3 bg-[#17261c] border border-[#78b887]/50 text-[#b7ebc3] text-xs text-center font-semibold">
              {claimedNotice}
            </div>
          )}

          <button
            type="button"
            disabled={!rewardInfo.available}
            onClick={onClaim}
            className={`w-full min-h-[46px] mt-5 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.2em] border tabular-nums ${
              rewardInfo.available
                ? 'bg-[#b87d2e] hover:bg-[#d19036] border-[#f4c772]/70 text-[#090d12] cursor-pointer'
                : 'bg-[#121922] border-[#334155]/60 text-[#64748b] cursor-not-allowed'
            }`}
          >
            {rewardInfo.available ? (
              <>
                <Coins className="w-4 h-4" />
                <span>Klaim Hadiah (+{rewardInfo.amount})</span>
              </>
            ) : (
              <span>Sudah Diklaim Hari Ini</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
