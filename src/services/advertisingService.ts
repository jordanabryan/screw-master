import { ref } from 'vue'
import { ADS } from '@/game/config/monetisation'
import { MOCK_MONETISATION } from './monetisationMode'

export type AdKind = 'rewarded' | 'interstitial'

/** Implement this with a Capacitor advertising plugin and pass it to `setAdsProvider`. */
export interface AdsProvider {
  readonly available: boolean
  /** Resolves to true only when the player earned the reward. */
  showRewarded(): Promise<boolean>
  showInterstitial(): Promise<void>
}

/** The simulated advert currently on screen, rendered by MockAd.vue. */
export const mockAd = ref<{ kind: AdKind; finish: (completed: boolean) => void } | null>(null)

const showMock = (kind: AdKind): Promise<boolean> => new Promise((resolve) => {
  mockAd.value = { kind, finish: (completed) => {
    mockAd.value = null
    resolve(completed)
  } }
})

const mockProvider: AdsProvider = {
  available: true,
  showRewarded: () => showMock('rewarded'),
  showInterstitial: async () => void (await showMock('interstitial')),
}
const noAds: AdsProvider = { available: false, showRewarded: async () => false, showInterstitial: async () => undefined }

export interface InterstitialState {
  levelsSince: number
  lastShownAt: number
}

export function shouldShowInterstitial(s: InterstitialState, level: number, adsRemoved: boolean, now: number): boolean {
  return !adsRemoved && level >= ADS.firstInterstitialLevel && s.levelsSince >= ADS.levelsBetweenInterstitials &&
    now - s.lastShownAt >= ADS.minimumSecondsBetween * 1000
}

class AdvertisingService {
  private provider: AdsProvider = MOCK_MONETISATION ? mockProvider : noAds
  private state: InterstitialState = { levelsSince: 0, lastShownAt: 0 }

  setProvider(provider: AdsProvider): void {
    this.provider = provider
  }

  get rewardedAvailable(): boolean {
    return this.provider.available
  }

  async rewarded(): Promise<boolean> {
    try {
      return await this.provider.showRewarded()
    } catch {
      return false
    }
  }

  /** Call between levels, never during play. */
  async betweenLevels(level: number, adsRemoved: boolean): Promise<void> {
    this.state.levelsSince++
    if (!this.provider.available || !shouldShowInterstitial(this.state, level, adsRemoved, Date.now())) return
    this.state = { levelsSince: 0, lastShownAt: Date.now() }
    await this.provider.showInterstitial().catch(() => undefined)
  }
}

export const ads = new AdvertisingService()
