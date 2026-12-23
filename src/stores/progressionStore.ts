import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { firstLevelOf, LEVELS_PER_WORLD, TOTAL_LEVELS } from '@/game/config/worlds'
import { asCount, asRecord } from './sanitise'

export const useProgressionStore = defineStore('progression', () => {
  /** Best star rating for each completed level. */
  const stars = ref<Record<string, number>>({})

  const starsOf = (level: number): number => stars.value[level] ?? 0
  const isUnlocked = (level: number): boolean => level >= 1 && level <= TOTAL_LEVELS && (level === 1 || starsOf(level - 1) > 0)
  const isWorldUnlocked = (world: number): boolean => isUnlocked(firstLevelOf(world))
  const worldStars = (world: number): number => {
    let sum = 0
    for (let i = 0; i < LEVELS_PER_WORLD; i++) sum += starsOf(firstLevelOf(world) + i)
    return sum
  }

  /** The first unfinished level, or the last one once everything is complete. */
  const currentLevel = computed(() => {
    for (let l = 1; l <= TOTAL_LEVELS; l++) if (!starsOf(l)) return l
    return TOTAL_LEVELS
  })
  const totalStars = computed(() => Object.values(stars.value).reduce((a, b) => a + b, 0))

  /** Stores the best result and returns the previous best. */
  function record(level: number, earned: number): number {
    const before = starsOf(level)
    if (earned > before) stars.value[level] = earned
    return before
  }

  const serialise = (): unknown => ({ stars: stars.value })

  function hydrate(data: unknown): void {
    const read: Record<string, number> = {}
    for (const [id, value] of Object.entries(asRecord(asRecord(data).stars))) {
      const n = asCount(value, 0)
      if (Number(id) >= 1 && Number(id) <= TOTAL_LEVELS && n >= 1 && n <= 3) read[id] = n
    }
    stars.value = read
  }

  return { stars, starsOf, isUnlocked, isWorldUnlocked, worldStars, currentLevel, totalStars, record, serialise, hydrate }
})
