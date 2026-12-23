import { defineStore } from 'pinia'
import { ref } from 'vue'
import { ECONOMY } from '@/game/config/economy'
import { dayKey, previousDay } from '@/services/dates'
import { asCount, asRecord, asString } from './sanitise'

export const usePlayerStore = defineStore('player', () => {
  const coins = ref<number>(ECONOMY.startingCoins)
  const daily = ref({ completedOn: '', streak: 0 })

  function earn(amount: number): void {
    coins.value += Math.max(0, Math.floor(amount))
  }

  function spend(amount: number): boolean {
    if (amount < 0 || coins.value < amount) return false
    coins.value -= amount
    return true
  }

  const dailyDone = (today = dayKey()): boolean => daily.value.completedOn === today
  /** The streak still alive today, counting today once it is complete. */
  const streak = (today = dayKey()): number => (dailyDone(today) || daily.value.completedOn === previousDay(today) ? daily.value.streak : 0)

  /** Records today's challenge and returns the reward, or 0 when it was already claimed. */
  function completeDaily(today = dayKey()): number {
    if (dailyDone(today)) return 0
    const days = streak(today) + 1
    daily.value = { completedOn: today, streak: days }
    const reward = ECONOMY.daily + ECONOMY.streakBonus * (Math.min(days, ECONOMY.streakCap) - 1)
    earn(reward)
    return reward
  }

  const serialise = (): unknown => ({ coins: coins.value, daily: daily.value })

  function hydrate(data: unknown): void {
    const d = asRecord(data)
    const day = asRecord(d.daily)
    coins.value = asCount(d.coins, ECONOMY.startingCoins)
    daily.value = { completedOn: asString(day.completedOn, ''), streak: asCount(day.streak, 0) }
  }

  return { coins, daily, earn, spend, dailyDone, streak, completeDaily, serialise, hydrate }
})
