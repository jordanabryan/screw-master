import type { StorageService } from '@/services/storageService'
import { useInventoryStore } from './inventoryStore'
import { usePlayerStore } from './playerStore'
import { useProgressionStore } from './progressionStore'
import { useSettingsStore } from './settingsStore'

const stores = () => ({
  player: usePlayerStore(), settings: useSettingsStore(), inventory: useInventoryStore(), progression: useProgressionStore(),
})

/** Loads every store and then saves each one whenever it changes. */
export async function initialisePersistence(storage: StorageService): Promise<void> {
  await Promise.all(Object.entries(stores()).map(async ([key, store]) => {
    store.hydrate(await storage.load(key))
    store.$subscribe(() => void storage.save(key, store.serialise()))
  }))
}

/** Clears progress but keeps settings and paid entitlements. */
export function resetProgress(): void {
  const { player, inventory, progression } = stores()
  const { adsRemoved, themePack } = inventory
  player.hydrate(null)
  progression.hydrate(null)
  inventory.hydrate({ adsRemoved, themePack })
}
