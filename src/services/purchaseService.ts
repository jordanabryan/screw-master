import type { ProductId } from '@/game/config/monetisation'
import { MOCK_MONETISATION } from './monetisationMode'

export type PurchaseResult = 'purchased' | 'cancelled' | 'failed'

/** Implement this with a Capacitor in-app purchase plugin and pass it to `setProvider`. */
export interface PurchaseProvider {
  readonly available: boolean
  /** True when no real money changes hands. */
  readonly simulated: boolean
  price(id: ProductId): string | null
  buy(id: ProductId): Promise<PurchaseResult>
  /** Non-consumable products the account already owns. */
  restore(): Promise<ProductId[]>
}

const mockProvider: PurchaseProvider = {
  available: true, simulated: true, price: () => null,
  buy: () => new Promise((resolve) => setTimeout(() => resolve('purchased'), 500)),
  restore: async () => [],
}
const noStore: PurchaseProvider = { available: false, simulated: false, price: () => null, buy: async () => 'failed', restore: async () => [] }

class PurchaseService {
  private provider: PurchaseProvider = MOCK_MONETISATION ? mockProvider : noStore

  setProvider(provider: PurchaseProvider): void {
    this.provider = provider
  }
  get available(): boolean {
    return this.provider.available
  }
  get simulated(): boolean {
    return this.provider.simulated
  }
  price(id: ProductId): string | null {
    return this.provider.price(id)
  }
  buy(id: ProductId): Promise<PurchaseResult> {
    return this.provider.buy(id).catch(() => 'failed' as const)
  }
  restore(): Promise<ProductId[]> {
    return this.provider.restore().catch(() => [])
  }
}

export const purchases = new PurchaseService()
