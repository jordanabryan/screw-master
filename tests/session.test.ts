import { describe, expect, it } from 'vitest'
import { seeded } from '@/game/logic/random'
import { GameSession, MAX_EXTRA_TRAY } from '@/game/logic/session'
import type { LevelData } from '@/game/logic/types'
import levels from '@/levels/levels.json'

const campaign = levels as unknown as LevelData[]

describe('session', () => {
  it('undo restores the exact position', () => {
    const s = new GameSession(campaign[20])
    const before = structuredClone(s.state)
    s.remove(s.data.solution[0])
    expect(s.state).not.toEqual(before)
    expect(s.undo()).toBe(true)
    expect(s.state).toEqual(before)
    expect(s.canUndo).toBe(false)
  })

  it('limits extra tray spaces', () => {
    const s = new GameSession(campaign[5])
    for (let i = 0; i < MAX_EXTRA_TRAY; i++) expect(s.addTraySpace()).toBe(true)
    expect(s.addTraySpace()).toBe(false)
    expect(s.tray).toBe(campaign[5].tray + MAX_EXTRA_TRAY)
  })

  it.each([8, 16, 24, 32, 40])('level %i can be finished by following hints', (id) => {
    const s = new GameSession(campaign[id - 1])
    while (!s.won) {
      const next = s.hint()
      expect(next).not.toBeNull()
      expect(typeof s.remove(next!)).toBe('object')
    }
  }, 40_000)

  it('the drill and crowbar alone can always clear a level', () => {
    for (const l of campaign) {
      const random = seeded(l.id)
      const s = new GameSession(l)
      for (let guard = 0; !s.won && guard < 100; guard++) {
        if (random() < 0.7) expect(s.autoRemove()).not.toBeNull()
        else s.removePanel(Math.floor(random() * l.panels.length))
      }
      expect(s.won).toBe(true)
      expect(s.state.queue).toEqual([])
      expect(s.state.open.every((b) => b === null)).toBe(true)
    }
  })
})
