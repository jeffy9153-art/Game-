/**
 * Web Rewarded Ad Adapter — ready to connect to Google AdSense H5 Games Ads,
 * CrazyGames, Poki, or any custom HTML5 rewarded video SDK without editing game logic.
 */

export type AdPlacement = 'revive' | 'double_coins' | 'free_coins';

export interface AdResult {
  rewarded: boolean;
  provider: 'custom' | 'adsense_h5' | 'preview';
  reason?: string;
}

interface CustomAdSdk {
  showRewarded: (placement: AdPlacement) => Promise<boolean>;
}

declare global {
  interface Window {
    KEJARAN_POCONG_AD_SDK?: CustomAdSdk;
    adBreak?: (config: {
      type: 'reward' | 'next' | 'start' | 'pause';
      name: string;
      beforeReward?: (showAdFn: () => void) => void;
      adDismissed?: () => void;
      adViewed?: () => void;
      adBreakDone?: (info: { breakStatus: string }) => void;
    }) => void;
  }
}

export function getActiveAdProvider(): 'custom' | 'adsense_h5' | 'preview' {
  if (typeof window !== 'undefined') {
    if (window.KEJARAN_POCONG_AD_SDK && typeof window.KEJARAN_POCONG_AD_SDK.showRewarded === 'function') {
      return 'custom';
    }
    if (typeof window.adBreak === 'function') {
      return 'adsense_h5';
    }
  }
  return 'preview';
}

export async function requestRewardedAd(
  placement: AdPlacement,
  onStartPreview: (placement: AdPlacement) => Promise<boolean>,
): Promise<AdResult> {
  const provider = getActiveAdProvider();

  if (provider === 'custom' && window.KEJARAN_POCONG_AD_SDK) {
    try {
      const ok = await window.KEJARAN_POCONG_AD_SDK.showRewarded(placement);
      return { rewarded: ok, provider: 'custom' };
    } catch (err) {
      return {
        rewarded: false,
        provider: 'custom',
        reason: err instanceof Error ? err.message : 'Ad SDK error',
      };
    }
  }

  if (provider === 'adsense_h5' && window.adBreak) {
    return new Promise<AdResult>((resolve) => {
      let settled = false;
      const done = (rewarded: boolean, reason?: string) => {
        if (settled) return;
        settled = true;
        resolve({ rewarded, provider: 'adsense_h5', reason });
      };
      try {
        window.adBreak?.({
          type: 'reward',
          name: placement,
          beforeReward: (showAdFn) => showAdFn(),
          adViewed: () => done(true),
          adDismissed: () => done(false, 'Iklan ditutup sebelum selesai'),
          adBreakDone: (info) => {
            if (!settled) {
              done(info.breakStatus === 'viewed', info.breakStatus);
            }
          },
        });
      } catch (err) {
        done(false, err instanceof Error ? err.message : 'AdSense error');
      }
    });
  }

  // Safe interactive preview countdown slot when no live ad unit SDK is mounted yet
  const rewarded = await onStartPreview(placement);
  return { rewarded, provider: 'preview' };
}
