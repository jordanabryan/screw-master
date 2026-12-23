import { contoursOf, edgeDistance, overlaps, SCREW_RADIUS, type Contours, type Point } from './geometry'
import type { Colour, LevelData, PanelData, ScrewKind } from './types'

/** Moving panels alternate between two positions. */
export type Phase = 0 | 1

export interface Screw {
  id: number
  panel: number
  colour: Colour
  kind: ScrewKind
  /** Spaces used in the spare tray. */
  size: number
  key: number
  pair: number
  x: number
  y: number
}

/** A level prepared for play: overlaps are worked out once and stored as panel bit masks. */
export interface Level {
  data: LevelData
  screws: Screw[]
  contours: Contours[]
  /** Screw ids for each panel. */
  held: number[][]
  /** For each phase and screw, the panels that physically cover it. */
  cover: [number[], number[]]
  /** For each phase and panel, the panels resting on it. Only filled in for heavy panels. */
  load: [number[], number[]]
}

export interface Box {
  /** Position in the level's box list. */
  id: number
  colour: Colour
  cap: number
  filled: number
}

export interface State {
  /** Removed screws, as two 30-bit masks. */
  lo: number
  hi: number
  /** Panels still in place, as a bit mask. */
  panels: number
  open: (Box | null)[]
  queue: Box[]
  tray: number[]
  phase: Phase
  /** Screws that have been put in the spare tray so far. */
  spares: number
}

export type Refusal = 'blocked' | 'heavy' | 'locked' | 'rusted' | 'partner' | 'full'

export type GameEvent =
  | { type: 'out'; screw: number; to: 'box'; slot: number; index: number }
  | { type: 'out'; screw: number; to: 'tray' }
  /** Sent ahead to a box that has not opened yet. */
  | { type: 'out'; screw: number; to: 'queue' }
  | { type: 'fall'; panel: number; last: number }
  | { type: 'unlock'; screw: number; key: number }
  | { type: 'ship'; slot: number }
  | { type: 'arrive'; slot: number; box: Box }
  | { type: 'transfer'; screw: number; slot: number; index: number }
  | { type: 'shift'; phase: Phase }

export const MAX_SCREWS = 60
export const MAX_PANELS = 30

export const panelAt = (p: PanelData, phase: Phase): Point => ({ x: p.x + (p.move ? p.move[0] * phase : 0), y: p.y + (p.move ? p.move[1] * phase : 0) })

export function screwAt(level: Level, id: number, phase: Phase): Point {
  const s = level.screws[id]
  const at = panelAt(level.data.panels[s.panel], phase)
  return { x: at.x + s.x, y: at.y + s.y }
}

export function prepare(data: LevelData): Level {
  const screws: Screw[] = []
  const held = data.panels.map((p, panel) => p.screws.map((s) => {
    const kind = s.kind ?? 'standard'
    screws.push({ id: screws.length, panel, colour: s.colour, kind, size: kind === 'bolt' ? 2 : 1, key: s.key ?? -1, pair: s.pair ?? -1, x: s.x, y: s.y })
    return screws.length - 1
  }))
  const level: Level = { data, screws, held, contours: data.panels.map(contoursOf), cover: [[], []], load: [[], []] }
  for (const phase of [0, 1] as const) {
    level.load[phase] = data.panels.map((p, i) => {
      if (p.kind !== 'heavy') return 0
      const at = panelAt(p, phase)
      let mask = 0
      for (let j = i + 1; j < data.panels.length; j++) {
        const top = panelAt(data.panels[j], phase)
        if (overlaps(level.contours[i], level.contours[j], top.x - at.x, top.y - at.y)) mask |= 1 << j
      }
      return mask
    })
    level.cover[phase] = screws.map((s) => {
      const at = screwAt(level, s.id, phase)
      let mask = 0
      for (let j = s.panel + 1; j < data.panels.length; j++) {
        const top = panelAt(data.panels[j], phase)
        if (edgeDistance(level.contours[j], at.x - top.x, at.y - top.y) < SCREW_RADIUS * 0.8) mask |= 1 << j
      }
      return mask
    })
  }
  return level
}

export function begin(level: Level): State {
  const boxes = level.data.boxes.map((b, id): Box => ({ id, ...b, filled: 0 }))
  return {
    lo: 0, hi: 0, panels: 2 ** level.data.panels.length - 1, phase: 0, spares: 0, tray: [],
    open: Array.from({ length: level.data.open }, (_, i) => boxes[i] ?? null), queue: boxes.slice(level.data.open),
  }
}

export const isOut = (st: State, id: number): boolean => ((id < 30 ? st.lo >> id : st.hi >> (id - 30)) & 1) === 1
export const isStanding = (st: State, panel: number): boolean => ((st.panels >> panel) & 1) === 1
export const isWon = (st: State): boolean => st.panels === 0
export const trayUsed = (level: Level, st: State): number => st.tray.reduce((n, id) => n + level.screws[id].size, 0)

/** Why a screw cannot turn, ignoring whether there is anywhere to put it. */
export function whyStuck(level: Level, st: State, id: number): Exclude<Refusal, 'full' | 'partner'> | null {
  const s = level.screws[id]
  if (level.cover[st.phase][id] & st.panels) return 'blocked'
  if (level.load[st.phase][s.panel] & st.panels) return 'heavy'
  if (s.key >= 0 && !isOut(st, s.key)) return 'locked'
  if (s.kind === 'rusted' && level.held[s.panel].some((o) => o !== id && !isOut(st, o))) return 'rusted'
  return null
}

const partnerOf = (level: Level, st: State, id: number): number => {
  const { pair } = level.screws[id]
  return pair >= 0 && !isOut(st, pair) ? pair : -1
}

const copy = (st: State): State => ({ ...st, open: [...st.open], queue: st.queue, tray: [...st.tray] })

/** The open box a screw would go in: the fullest one that matches. */
function boxFor(st: State, colour: Colour): number {
  let slot = -1
  st.open.forEach((b, i) => {
    if (b && b.colour === colour && (slot < 0 || b.cap - b.filled < st.open[slot]!.cap - st.open[slot]!.filled)) slot = i
  })
  return slot
}

function putInBox(st: State, slot: number): number {
  const box = st.open[slot]!
  st.open[slot] = { ...box, filled: box.filled + 1 }
  return box.filled
}

/** Ships full boxes, opens the next ones and lets waiting spares hop in, until nothing changes. */
function settle(level: Level, st: State, events: GameEvent[]): void {
  for (;;) {
    const slot = st.open.findIndex((b) => b !== null && b.filled >= b.cap)
    if (slot >= 0) {
      events.push({ type: 'ship', slot })
      const [next, ...rest] = st.queue
      st.open[slot] = next ?? null
      st.queue = rest
      if (next) events.push({ type: 'arrive', slot, box: next })
      continue
    }
    const i = st.tray.findIndex((id) => boxFor(st, level.screws[id].colour) >= 0)
    if (i < 0) return
    const [screw] = st.tray.splice(i, 1)
    const to = boxFor(st, level.screws[screw].colour)
    events.push({ type: 'transfer', screw, slot: to, index: putInBox(st, to) })
  }
}

function takeOut(level: Level, st: State, id: number, events: GameEvent[]): void {
  if (id < 30) st.lo |= 1 << id
  else st.hi |= 1 << (id - 30)
  for (const s of level.screws) if (s.key === id && !isOut(st, s.id)) events.push({ type: 'unlock', screw: s.id, key: id })
  const { panel } = level.screws[id]
  if (isStanding(st, panel) && level.held[panel].every((o) => isOut(st, o))) {
    st.panels &= ~(1 << panel)
    events.push({ type: 'fall', panel, last: id })
  }
}

function slide(level: Level, st: State, events: GameEvent[]): void {
  if (!level.data.panels.some((p) => p.move)) return
  st.phase = st.phase ? 0 : 1
  events.push({ type: 'shift', phase: st.phase })
}

export interface Outcome { state: State; events: GameEvent[] }

/** Removes a screw, and its magnetic partner, or explains why that is not possible. */
export function remove(level: Level, from: State, id: number, tray: number): Outcome | Refusal {
  const why = whyStuck(level, from, id)
  if (why) return why
  const partner = partnerOf(level, from, id)
  if (partner >= 0 && whyStuck(level, from, partner)) return 'partner'
  const st = copy(from)
  const events: GameEvent[] = []
  for (const s of partner >= 0 ? [id, partner] : [id]) {
    const slot = boxFor(st, level.screws[s].colour)
    if (slot >= 0) events.push({ type: 'out', screw: s, to: 'box', slot, index: putInBox(st, slot) })
    else {
      if (trayUsed(level, st) + level.screws[s].size > tray) return 'full'
      st.tray.push(s)
      st.spares++
      events.push({ type: 'out', screw: s, to: 'tray' })
    }
    takeOut(level, st, s, events)
    settle(level, st, events)
  }
  slide(level, st, events)
  return { state: st, events }
}

/** Power-ups send screws straight to their own box, even when it has not opened yet. */
export function deliver(level: Level, from: State, ids: number[]): Outcome {
  const st = copy(from)
  const events: GameEvent[] = []
  for (const s of ids) {
    const { colour } = level.screws[s]
    const slot = boxFor(st, colour)
    if (slot >= 0) events.push({ type: 'out', screw: s, to: 'box', slot, index: putInBox(st, slot) })
    else {
      const i = st.queue.findIndex((b) => b.colour === colour)
      st.queue = st.queue.map((b, k) => (k === i ? { ...b, filled: b.filled + 1 } : b)).filter((b) => b.filled < b.cap)
      events.push({ type: 'out', screw: s, to: 'queue' })
    }
    takeOut(level, st, s, events)
    settle(level, st, events)
  }
  return { state: st, events }
}

/** Every legal move. A magnetic pair is listed once, unless only one order fits. */
export function moves(level: Level, st: State, tray: number): Array<{ id: number; next: State }> {
  const out: Array<{ id: number; next: State }> = []
  const done = new Set<number>()
  for (const s of level.screws) {
    if (isOut(st, s.id) || done.has(s.id)) continue
    const result = remove(level, st, s.id, tray)
    if (typeof result === 'string') continue
    if (s.pair >= 0) done.add(s.pair)
    out.push({ id: s.id, next: result.state })
  }
  return out
}

export const canMove = (level: Level, st: State, tray: number): boolean =>
  level.screws.some((s) => !isOut(st, s.id) && typeof remove(level, st, s.id, tray) !== 'string')
