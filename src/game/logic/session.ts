import { begin, canMove, deliver, isOut, isStanding, isWon, prepare, remove, trayUsed, whyStuck, type GameEvent, type Level, type Refusal, type State } from './rules'
import { solve } from './solver'
import type { LevelData } from './types'

export const MAX_EXTRA_TRAY = 2

/** One attempt at a level: the current position, undo history and power-up effects. */
export class GameSession {
  readonly level: Level
  state: State
  /** Tray spaces added by power-ups. They survive undo. */
  extra = 0
  private history: State[] = []
  private readonly uncapped = new Set<number>()

  constructor(readonly data: LevelData) {
    this.level = prepare(data)
    this.state = begin(this.level)
  }

  get tray(): number { return this.data.tray + this.extra }
  get trayUsed(): number { return trayUsed(this.level, this.state) }
  get remaining(): number { return this.level.screws.filter((s) => !isOut(this.state, s.id)).length }
  get won(): boolean { return isWon(this.state) }
  get stuck(): boolean { return !this.won && !canMove(this.level, this.state, this.tray) }
  get canUndo(): boolean { return this.history.length > 0 }

  isCapped(id: number): boolean {
    return this.level.screws[id].kind === 'hidden' && !this.uncapped.has(id)
  }

  uncap(id: number): void {
    this.uncapped.add(id)
  }

  remove(id: number): GameEvent[] | Refusal {
    const result = remove(this.level, this.state, id, this.tray)
    if (typeof result === 'string') return result
    this.history.push(this.state)
    this.state = result.state
    return result.events
  }

  undo(): boolean {
    const last = this.history.pop()
    if (last) this.state = last
    return last !== undefined
  }

  addTraySpace(): boolean {
    if (this.extra >= MAX_EXTRA_TRAY) return false
    this.extra++
    return true
  }

  /** The next move of a good solution from here, or null when none was found. */
  hint(): number | null {
    const found = solve(this.level, this.state, this.tray, 60) ?? solve(this.level, this.state, this.tray, 500)
    return found?.moves[0] ?? null
  }

  /** Pulls the most awkward reachable screw: one with no open box, from the emptiest panel. */
  autoRemove(): GameEvent[] | null {
    const { level, state } = this
    const reachable = level.screws.filter((s) => !isOut(state, s.id) && whyStuck(level, state, s.id) !== 'blocked')
    if (!reachable.length) return null
    const score = (id: number): number => {
      const s = level.screws[id]
      const left = level.held[s.panel].filter((o) => !isOut(state, o)).length
      return left - (state.open.some((b) => b?.colour === s.colour) ? 0 : 10) + (whyStuck(level, state, id) ? 5 : 0)
    }
    return this.force([reachable.reduce((a, b) => (score(b.id) < score(a.id) ? b : a)).id])
  }

  removePanel(panel: number): GameEvent[] | null {
    if (!isStanding(this.state, panel)) return null
    return this.force(this.level.held[panel].filter((id) => !isOut(this.state, id)))
  }

  /** Undoing past a spent power-up would waste it, so history starts again here. */
  private force(ids: number[]): GameEvent[] {
    const { state, events } = deliver(this.level, this.state, ids)
    this.state = state
    this.history = []
    return events
  }
}
