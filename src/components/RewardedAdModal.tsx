import React, { useEffect, useState } from 'react';
import { Tv, X } from 'lucide-react';
import { AdPlacement } from '../services/adAdapter';

interface RewardedAdModalProps {
  placement: AdPlacement | null;
  onComplete: (rewarded: boolean) => void;
}

const PLACEMENT_LABEL: Record<AdPlacement, string> = {
  revive: 'Bangkit Lagi di Jalan Desa',
  double_coins: 'Bonus Koin 2× Akhir Lari',
  free_coins: 'Bonus Koin Gratis di Toko',
};

const PREVIEW_DURATION_SEC = 3;

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({ placement, onComplete }) => {
  const [secondsLeft, setSecondsLeft] = useState(PREVIEW_DURATION_SEC);

  useEffect(() => {
    if (!placement) return;
    setSecondsLeft(PREVIEW_DURATION_SEC);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [placement]);

  if (!placement) return null;

  const progressPct = ((PREVIEW_DURATION_SEC - secondsLeft) / PREVIEW_DURATION_SEC) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(3, 6, 10, 0.92)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Slot Iklan Rewarded"
        className="w-full max-w-sm bg-[#0d1520] border border-[#64748b]/80 shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-6 text-center"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#94a3b8]">
            <Tv className="w-4 h-4 text-[#f2b35c]" />
            <span>Slot Iklan Web (Preview)</span>
          </div>
          <button
            type="button"
            onClick={() => onComplete(false)}
            aria-label="Batalkan iklan"
            className="w-9 h-9 flex items-center justify-center text-[#94a3b8] hover:text-[#f1f5f9] border border-[#334155]/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-6 px-4 bg-[#070c14] border border-[#334155]/75 mb-4">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#d9a24b] mb-2">
            Siap Integrasi SDK Iklan
          </div>
          <div className="text-base font-bold text-[#f4efe6] mb-1.5">
            {PLACEMENT_LABEL[placement]}
          </div>
          <p className="text-[11px] text-[#94a3b8] leading-relaxed">
            Saat dipublikasikan dengan Google AdSense H5 Games Ads atau SDK video kustom, tayangan iklan akan tampil di slot ini.
          </p>

          <div className="mt-5 h-2 bg-[#131d2b] border border-[#334155]/80 overflow-hidden">
            <div
              className="h-full bg-[#d9a24b] transition-[width] duration-300 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-[#cbd5e1] tabular-nums">
            {secondsLeft > 0 ? `Selesai dalam ${secondsLeft} detik...` : 'Hadiah siap diklaim!'}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={() => onComplete(true)}
            className={`w-full min-h-[46px] text-xs font-bold uppercase tracking-[0.18em] border ${
              secondsLeft === 0
                ? 'bg-[#b87d2e] hover:bg-[#d19036] border-[#f4c772]/70 text-[#090d12] cursor-pointer'
                : 'bg-[#151e2b] border-[#334155]/60 text-[#64748b] cursor-not-allowed'
            }`}
          >
            {secondsLeft === 0 ? 'Ambil Hadiah' : 'Menunggu Selesai'}
          </button>
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="w-full min-h-[42px] bg-transparent hover:bg-white/5 border border-[#334155]/60 text-[#94a3b8] text-[11px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
          >
            Tutup Tanpa Hadiah
          </button>
        </div>
      </div>
    </div>
  );
};
