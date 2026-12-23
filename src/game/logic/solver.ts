import { shuffled, type Random } from './random'
import { begin, isOut, isWon, moves, remove, trayUsed, whyStuck, type Level, type Screw, type State } from './rules'

export interface Solution { moves: number[]; spares: number }
interface Node { state: State; move: number; from: Node | null; rank: number }

const keyOf = (s: State): string =>
  `${s.lo},${s.hi},${s.phase},${s.queue.length},${s.open.map((b) => (b ? b.id * 10 + b.filled : '-')).join()},${s.queue.reduce((n, b) => n + b.filled, 0)}`

/**
 * Beam search for the removal order that uses the spare tray least. It keeps the `width`
 * most promising positions after each move, so a wider beam finds better answers more slowly.
 */
export function solve(level: Level, start: State, tray: number, width = 150): Solution | null {
  let beam: Node[] = [{ state: start, move: -1, from: null, rank: 0 }]
  let best: Node | null = null
  while (beam.length) {
    const next = new Map<string, Node>()
    for (const node of beam) {
      for (const { id, next: state } of moves(level, node.state, tray)) {
        if (best && state.spares >= best.state.spares) continue
        const child: Node = { state, move: id, from: node, rank: state.spares + trayUsed(level, state) * 0.7 }
        if (isWon(state)) {
          best = child
          continue
        }
        const key = keyOf(state)
        const seen = next.get(key)
        if (!seen || state.spares < seen.state.spares) next.set(key, child)
      }
    }
    beam = [...next.values()].sort((a, b) => a.rank - b.rank).slice(0, width)
  }
  if (!best) return null
  const path: number[] = []
  for (let n: Node | null = best; n && n.move >= 0; n = n.from) path.unshift(n.move)
  return { moves: path, spares: best.state.spares - start.spares }
}

/** How often a casual player, who takes any matching screw and otherwise guesses, finishes the level. */
export function casualWinRate(level: Level, tray: number, games: number, random: Random): number {
  let won = 0
  for (let g = 0; g < games; g++) {
    let st = begin(level)
    while (!isWon(st)) {
      const turning = shuffled(level.screws.filter((s) => !isOut(st, s.id) && !whyStuck(level, st, s.id)), random)
      const matches = (s: Screw): boolean => st.open.some((b) => b?.colour === s.colour)
      let next: State | null = null
      for (const s of [...turning.filter(matches), ...turning.filter((s) => !matches(s))]) {
        const result = remove(level, st, s.id, tray)
        if (typeof result === 'string') continue
        next = result.state
        break
      }
      if (!next) break
      st = next
    }
    if (isWon(st)) won++
  }
  return won / games
}

/** Replays a list of moves and returns the final position, or null if any move is illegal. */
export function replay(level: Level, list: number[], tray: number): State | null {
  let st = begin(level)
  for (const id of list) {
    const result = remove(level, st, id, tray)
    if (typeof result === 'string') return null
    st = result.state
  }
  return st
}
