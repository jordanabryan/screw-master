import { defineStore } from 'pinia'
import { ref } from 'vue'
import { POWER_UP_INFO, STARTING_POWER_UPS } from '@/game/config/economy'
import type { Product } from '@/game/config/monetisation'
import { THEME_IDS, THEMES, type ThemeId } from '@/game/config/worlds'
import { POWER_UPS, type PowerUp } from '@/game/logic/types'
import { usePlayerStore } from './playerStore'
import { asBool, asCount, asListOf, asRecord } from './sanitise'

export const useInventoryStore = defineStore('inventory', () => {
  const powerUps = ref<Record<PowerUp, number>>({ ...STARTING_POWER_UPS })
  const themes = ref<ThemeId[]>(['site'])
  const theme = ref<ThemeId>('site')
  /** Bought with real money, so a progress reset must keep them. */
  const adsRemoved = ref(false)
  const themePack = ref(false)

  const owns = (id: ThemeId): boolean => themePack.value || themes.value.includes(id)

  function addPowerUp(id: PowerUp, count = 1): void {
    powerUps.value[id] += count
  }

  function consume(id: PowerUp): boolean {
    if (powerUps.value[id] <= 0) return false
    powerUps.value[id]--
    return true
  }

  function buyPowerUp(id: PowerUp): boolean {
    if (!usePlayerStore().spend(POWER_UP_INFO[id].price)) return false
    addPowerUp(id)
    return true
  }

  function buyTheme(id: ThemeId): boolean {
    const item = THEMES.find((t) => t.id === id)
    if (!item || owns(id) || !usePlayerStore().spend(item.price)) return false
    themes.value.push(id)
    return true
  }

  function selectTheme(id: ThemeId): void {
    if (owns(id)) theme.value = id
  }

  /** Hands over a purchase. Restoring only returns the permanent parts. */
  function grant(product: Product, restoring = false): void {
    if (product.removesAds) adsRemoved.value = true
    if (product.allThemes) themePack.value = true
    if (restoring) return
    usePlayerStore().earn(product.coins ?? 0)
    for (const id of POWER_UPS) addPowerUp(id, product.powerUps?.[id] ?? 0)
  }

  const serialise = (): unknown => ({ powerUps: powerUps.value, themes: themes.value, theme: theme.value, adsRemoved: adsRemoved.value, themePack: themePack.value })

  function hydrate(data: unknown): void {
    const d = asRecord(data)
    const p = asRecord(d.powerUps)
    powerUps.value = Object.fromEntries(POWER_UPS.map((id) => [id, asCount(p[id], STARTING_POWER_UPS[id])])) as Record<PowerUp, number>
    themes.value = asListOf(d.themes, THEME_IDS)
    if (!themes.value.includes('site')) themes.value.unshift('site')
    adsRemoved.value = asBool(d.adsRemoved, false)
    themePack.value = asBool(d.themePack, false)
    theme.value = THEME_IDS.find((id) => id === d.theme && owns(id)) ?? 'site'
  }

  return { powerUps, themes, theme, adsRemoved, themePack, owns, addPowerUp, consume, buyPowerUp, buyTheme, selectTheme, grant, serialise, hydrate }
})
