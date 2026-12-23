import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { PRODUCTS } from '@/game/config/monetisation'
import { memoryDriver, StorageService } from '@/services/storageService'
import { useInventoryStore } from '@/stores/inventoryStore'
import { initialisePersistence, resetProgress } from '@/stores/persistence'
import { usePlayerStore } from '@/stores/playerStore'
import { useProgressionStore } from '@/stores/progressionStore'

beforeEach(() => setActivePinia(createPinia()))

describe('saving', () => {
  it('ignores corrupted data', async () => {
    await initialisePersistence(new StorageService(memoryDriver({ 'screw-master:player': '{"coins":"lots"}', 'screw-master:inventory': 'nonsense', 'screw-master:progression': '{"stars":{"1":9,"2":2}}' })))
    expect(usePlayerStore().coins).toBe(200)
    expect(useInventoryStore().theme).toBe('site')
    expect(useProgressionStore().stars).toEqual({ 2: 2 })
  })

  it('keeps paid items through a progress reset', () => {
    const inventory = useInventoryStore()
    for (const p of PRODUCTS) inventory.grant(p)
    resetProgress()
    expect(inventory.adsRemoved).toBe(true)
    expect(inventory.owns('gold')).toBe(true)
    expect(usePlayerStore().coins).toBe(200)
  })
})

describe('progress', () => {
  it('unlocks one level at a time and keeps the best score', () => {
    const p = useProgressionStore()
    expect([p.isUnlocked(1), p.isUnlocked(2)]).toEqual([true, false])
    p.record(1, 3)
    p.record(1, 1)
    expect(p.starsOf(1)).toBe(3)
    expect(p.isUnlocked(2)).toBe(true)
  })

  it('pays the daily reward once and grows with a streak', () => {
    const p = usePlayerStore()
    expect(p.completeDaily('2026-01-01')).toBe(80)
    expect(p.completeDaily('2026-01-01')).toBe(0)
    expect(p.completeDaily('2026-01-02')).toBe(90)
    expect(p.completeDaily('2026-01-09')).toBe(80)
  })
})
