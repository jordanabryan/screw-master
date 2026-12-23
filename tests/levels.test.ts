import { describe, expect, it } from 'vitest'
import { TOTAL_LEVELS } from '@/game/config/worlds'
import { starsFor } from '@/game/logic/scoring'
import { GameSession } from '@/game/logic/session'
import type { LevelData } from '@/game/logic/types'
import { validateLevel } from '@/game/logic/validate'
import { disguise } from '@/levels'
import daily from '@/levels/daily.json'
import levels from '@/levels/levels.json'

const campaign = levels as unknown as LevelData[]
const pool = daily as unknown as LevelData[]

describe('campaign', () => {
  it('has every level, in order', () => expect(campaign.map((l) => l.id)).toEqual(Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1)))
  it.each(campaign.map((l) => [l.id, l] as const))('level %i is valid and solvable', (_, l) => expect(validateLevel(l)).toEqual([]))
  it('gives three stars for the intended solution', () => {
    for (const l of campaign) {
      const s = new GameSession(l)
      for (const id of l.solution) expect(typeof s.remove(id)).toBe('object')
      expect(s.won).toBe(true)
      expect(starsFor(l.par, s.level.screws.length, s.state.spares)).toBe(3)
    }
  })
})

describe('daily challenges', () => {
  it.each(pool.map((l) => [l.id, l] as const))('%i stays solvable however it is disguised', (id, l) => {
    expect(validateLevel(l)).toEqual([])
    expect(validateLevel(disguise(l, true, id))).toEqual([])
  })
})
