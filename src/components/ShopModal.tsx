import React, { useState } from 'react';
import { Check, Coins, Flashlight, Play, X, Zap } from 'lucide-react';
import {
  FLASHLIGHT_SKINS,
  FlashlightSkinId,
  FREE_AD_COINS_REWARD,
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  PlayerProfile,
} from '../game/progression';

interface ShopModalProps {
  open: boolean;
  profile: PlayerProfile;
  adBusy: boolean;
  adNotice: string | null;
  onClose: () => void;
  onSelectOrBuySkin: (skinId: FlashlightSkinId) => void;
  onBuyUpgrade: (type: 'flashlight' | 'stamina') => void;
  onWatchFreeCoinsAd: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  profile,
  adBusy,
  adNotice,
  onClose,
  onSelectOrBuySkin,
  onBuyUpgrade,
  onWatchFreeCoinsAd,
}) => {
  const [tab, setTab] = useState<'skins' | 'upgrades'>('skins');

  if (!open) return null;

  const flashlightCost = getUpgradeCost('flashlight', profile.flashlightLevel);
  const staminaCost = getUpgradeCost('stamina', profile.staminaLevel);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ background: 'rgba(5, 9, 15, 0.86)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Toko Perlengkapan"
        className="w-full max-w-lg max-h-[88vh] flex flex-col bg-[#0d1520] border border-[#475569]/75 shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#334155]/70">
          <div>
            <div className="text-[10px] uppercase tracking-[0.26em] text-[#d9a24b] font-bold">
              Persiapan Malam
            </div>
            <h2
              className="text-xl sm:text-2xl font-black tracking-[0.1em] uppercase text-[#f4efe6]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Toko
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#070c14] border border-[#d9a24b]/50 text-[#f2b35c] font-bold text-sm tabular-nums">
              <Coins className="w-4 h-4 shrink-0" />
              <span>{profile.coins.toLocaleString('id-ID')}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup toko"
              className="w-11 h-11 flex items-center justify-center text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-white/5 border border-[#334155]/70 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-[#334155]/70 bg-[#070c14]/70">
          <button
            type="button"
            onClick={() => setTab('skins')}
            className={`min-h-[46px] flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] border-b-2 transition-colors cursor-pointer ${
              tab === 'skins'
                ? 'border-[#d9a24b] text-[#f2b35c] bg-[#131d2b]/70'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Flashlight className="w-4 h-4" />
            <span>Skin Senter</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`min-h-[46px] flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] border-b-2 transition-colors cursor-pointer ${
              tab === 'upgrades'
                ? 'border-[#d9a24b] text-[#f2b35c] bg-[#131d2b]/70'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Upgrade</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {tab === 'skins' ? (
            FLASHLIGHT_SKINS.map((skin) => {
              const owned = profile.ownedSkins.includes(skin.id);
              const equipped = profile.equippedSkinId === skin.id;
              const canAfford = profile.coins >= skin.priceCoins;
              return (
                <div
                  key={skin.id}
                  className={`flex items-center justify-between gap-3 p-3.5 border transition-colors ${
                    equipped
                      ? 'bg-[#152233] border-[#d9a24b]/80'
                      : 'bg-[#070c14]/75 border-[#334155]/70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-11 h-11 shrink-0 border border-white/25"
                      style={{
                        background: `radial-gradient(circle at 38% 38%, #ffffff 0%, ${skin.swatchHex} 45%, #090d14 100%)`,
                        boxShadow: `0 0 18px ${skin.swatchHex}55`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#f4efe6] truncate">{skin.name}</div>
                      <div className="text-[11px] text-[#94a3b8] leading-snug mt-0.5">
                        {skin.description}
                      </div>
                      <div className="text-[10px] uppercase tracking-[0.14em] text-[#cbd5e1]/80 mt-1 tabular-nums">
                        Terang {Math.round(skin.intensityBoost * 100)}%
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onSelectOrBuySkin(skin.id)}
                    className={`shrink-0 min-h-[44px] min-w-[96px] px-3 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] border transition-colors tabular-nums ${
                      equipped
                        ? 'bg-[#2a3b2e] border-[#78b887]/70 text-[#b7ebc3] cursor-default'
                        : owned
                          ? 'bg-[#1d3557] hover:bg-[#274775] border-[#64748b]/70 text-[#f1f5f9] cursor-pointer'
                          : canAfford
                            ? 'bg-[#b87d2e] hover:bg-[#d19036] border-[#f4c772]/60 text-[#090d12] cursor-pointer'
                            : 'bg-[#121922] border-[#334155]/60 text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Dipakai</span>
                      </>
                    ) : owned ? (
                      <span>Pakai</span>
                    ) : (
                      <>
                        <Coins className="w-3.5 h-3.5" />
                        <span>{skin.priceCoins}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="space-y-3.5">
              {/* Flashlight Upgrade */}
              <div className="p-4 bg-[#070c14]/80 border border-[#334155]/75">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#f4efe6]">
                      <Flashlight className="w-4 h-4 text-[#f2b35c]" />
                      <span>Daya Senter</span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1 leading-relaxed">
                      Menambah jangkauan sorot cahaya, lebar kerucut, dan intensitas agar rintangan terlihat lebih jauh.
                    </p>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#f2b35c] tabular-nums shrink-0">
                    Lv {profile.flashlightLevel}/{MAX_UPGRADE_LEVEL}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 my-3.5">
                  {[1, 2, 3, 4].map((lv) => (
                    <div
                      key={lv}
                      className={`h-2 border ${
                        lv <= profile.flashlightLevel
                          ? 'bg-[#d9a24b] border-[#f4c772]/80'
                          : 'bg-[#121a26] border-[#334155]/80'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={flashlightCost === null || profile.coins < flashlightCost}
                  onClick={() => onBuyUpgrade('flashlight')}
                  className={`w-full min-h-[44px] flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] border tabular-nums ${
                    flashlightCost === null
                      ? 'bg-[#1b2920] border-[#78b887]/50 text-[#a5dfb2] cursor-default'
                      : profile.coins >= flashlightCost
                        ? 'bg-[#b87d2e] hover:bg-[#d19036] border-[#f4c772]/60 text-[#090d12] cursor-pointer'
                        : 'bg-[#121922] border-[#334155]/60 text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  {flashlightCost === null ? (
                    <span>Level Maksimal</span>
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5" />
                      <span>Tingkatkan ({flashlightCost})</span>
                    </>
                  )}
                </button>
              </div>

              {/* Stamina Upgrade */}
              <div className="p-4 bg-[#070c14]/80 border border-[#334155]/75">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#f4efe6]">
                      <Zap className="w-4 h-4 text-[#cbd5e1]" />
                      <span>Stamina Lari</span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] mt-1 leading-relaxed">
                      Mengurangi konsumsi tenaga saat sprint dan mempercepat pemulihan napas ketika berjalan.
                    </p>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#cbd5e1] tabular-nums shrink-0">
                    Lv {profile.staminaLevel}/{MAX_UPGRADE_LEVEL}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 my-3.5">
                  {[1, 2, 3, 4].map((lv) => (
                    <div
                      key={lv}
                      className={`h-2 border ${
                        lv <= profile.staminaLevel
                          ? 'bg-[#cbd5e1] border-[#f8fafc]/80'
                          : 'bg-[#121a26] border-[#334155]/80'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={staminaCost === null || profile.coins < staminaCost}
                  onClick={() => onBuyUpgrade('stamina')}
                  className={`w-full min-h-[44px] flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] border tabular-nums ${
                    staminaCost === null
                      ? 'bg-[#1b2920] border-[#78b887]/50 text-[#a5dfb2] cursor-default'
                      : profile.coins >= staminaCost
                        ? 'bg-[#b87d2e] hover:bg-[#d19036] border-[#f4c772]/60 text-[#090d12] cursor-pointer'
                        : 'bg-[#121922] border-[#334155]/60 text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  {staminaCost === null ? (
                    <span>Level Maksimal</span>
                  ) : (
                    <>
                      <Coins className="w-3.5 h-3.5" />
                      <span>Tingkatkan ({staminaCost})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer: Optional Free Coins Rewarded Ad Slot */}
        <div className="px-5 py-4 border-t border-[#334155]/70 bg-[#070c14]/90 space-y-2">
          <button
            type="button"
            disabled={adBusy}
            onClick={onWatchFreeCoinsAd}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 bg-[#16283e] hover:bg-[#1f3754] active:bg-[#101e30] border border-[#64748b]/70 text-[#f1f5f9] text-xs font-bold uppercase tracking-[0.16em] cursor-pointer disabled:opacity-60 disabled:cursor-wait tabular-nums"
          >
            <Play className="w-4 h-4 text-[#f2b35c]" />
            <span>Koin Gratis (+{FREE_AD_COINS_REWARD} · Iklan)</span>
          </button>
          {adNotice && (
            <div className="text-center text-[11px] text-[#f2b35c] tracking-wide">{adNotice}</div>
          )}
        </div>
      </div>
    </div>
  );
};
