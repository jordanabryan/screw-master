import type { PowerUp } from '../logic/types'

export const PRODUCT_IDS = ['coins_small', 'coins_large', 'theme_pack', 'remove_ads'] as const
export type ProductId = (typeof PRODUCT_IDS)[number]

export interface Product {
  id: ProductId
  name: string
  about: string
  coins?: number
  powerUps?: Partial<Record<PowerUp, number>>
  /** Unlocks every theme. Owned for good, so it can be restored. */
  allThemes?: boolean
  /** Owned for good, so it can be restored. */
  removesAds?: boolean
}

export const PRODUCTS: Product[] = [
  { id: 'coins_small', name: 'Coin tin', about: '500 coins', coins: 500 },
  { id: 'coins_large', name: 'Coin toolbox', about: '2,500 coins and 3 of each power-up', coins: 2500, powerUps: { hint: 3, undo: 3, extra: 3, auto: 3, crowbar: 3 } },
  { id: 'theme_pack', name: 'Theme pack', about: 'Every board theme. Changes looks only', allThemes: true },
  { id: 'remove_ads', name: 'Remove ads', about: 'No adverts between levels', removesAds: true },
]

export const ADS = { firstInterstitialLevel: 6, levelsBetweenInterstitials: 3, minimumSecondsBetween: 120 } as const
