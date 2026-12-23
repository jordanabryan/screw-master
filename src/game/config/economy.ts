import type { IconName } from '@/components/ui/icons'
import type { PowerUp } from '../logic/types'

export const ECONOMY = {
  startingCoins: 200,
  firstClear: 25,
  perNewStar: 15,
  replay: 5,
  daily: 80,
  /** Extra coins for each day of a daily-challenge streak, up to `streakCap` days. */
  streakBonus: 10,
  streakCap: 7,
  rewardedCoins: 50,
} as const

export const STARTING_POWER_UPS: Record<PowerUp, number> = { hint: 3, undo: 5, extra: 2, auto: 1, crowbar: 1 }

export interface PowerUpInfo {
  name: string
  short: string
  icon: IconName
  about: string
  price: number
}

export const POWER_UP_INFO: Record<PowerUp, PowerUpInfo> = {
  hint: { name: 'Hint', short: 'Hint', icon: 'hint', about: 'Shows a good screw to remove next.', price: 50 },
  undo: { name: 'Undo', short: 'Undo', icon: 'undo', about: 'Puts the last screw back.', price: 30 },
  extra: { name: 'Bigger tray', short: 'Tray', icon: 'tray', about: 'Adds a space to the spare tray for this level.', price: 90 },
  auto: { name: 'Power drill', short: 'Drill', icon: 'drill', about: 'Pulls out an awkward screw and sends it straight to its box.', price: 100 },
  crowbar: { name: 'Crowbar', short: 'Crowbar', icon: 'crowbar', about: 'Rips off any panel you choose. Its screws go straight to their boxes.', price: 160 },
}
