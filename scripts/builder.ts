import { edgeDistance, SCREW_RADIUS, type Point } from '../src/game/logic/geometry'
import { seeded, shuffled, type Random } from '../src/game/logic/random'
import { begin, isOut, moves, panelAt, prepare } from '../src/game/logic/rules'
import { casualWinRate, solve } from '../src/game/logic/solver'
import { COLOURS, type BoxData, type Colour, type LevelData, type PanelData, type PanelKind } from '../src/game/logic/types'
import { MIN_SCREW_GAP, validateLevel } from '../src/game/logic/validate'
import { anchors, LAYOUTS, SLIDES, type LayoutName } from './layouts'
import { DAILY, specFor, type LevelSpec } from './level-specs'

const round = (n: number): number => Math.round(n * 100) / 100

export function buildPanels(spec: LevelSpec, id: number, random: Random): PanelData[] | null {
  const world = id > DAILY ? 5 : Math.ceil(id / 8)
  const usual: PanelKind = world === 3 || world === 4 ? 'metal' : 'wood'
  const panels: PanelData[] = spec.layers.flatMap((layer) => {
    const name = layer.replace('*', '') as LayoutName
    const slides = layer.endsWith('*') ? SLIDES[name] : undefined
    return LAYOUTS[name]().map((b, i) => ({ ...b, kind: usual, ...(slides ? { move: slides[i % slides.length] } : {}), screws: [] }))
  })

  const free = new Set(panels.keys())
  const take = (kind: PanelKind, count: number, fits: (i: number) => boolean): void => {
    for (const i of shuffled([...free].filter(fits), random).slice(0, count)) {
      panels[i].kind = kind
      free.delete(i)
    }
  }
  // Heavy panels need something on top of them, and glass needs something behind it.
  take('heavy', spec.panels?.heavy ?? 0, (i) => i < panels.length / 2 && !panels[i].move)
  take('glass', spec.panels?.glass ?? 0, (i) => i >= panels.length / 3)
  take('wood', spec.panels?.wood ?? 0, () => true)
  take('metal', spec.panels?.metal ?? 0, () => true)

  const bury = random() * Math.min(1.6, id / 8)
  // Work out which screw positions are clearly covered or clearly in the open.
  const level = prepare({ id: 0, panels, boxes: [], open: 1, tray: 0, par: 0, solution: [] })
  const spots = panels.map((p, i) => {
    const good = anchors(p).filter((a) => ([0, 1] as const).every((phase) => {
      const at = panelAt(p, phase)
      return panels.every((q, j) => {
        if (j <= i) return true
        const top = panelAt(q, phase)
        const d = edgeDistance(level.contours[j], at.x + a.x - top.x, at.y + a.y - top.y)
        return d <= -SCREW_RADIUS * 0.3 || d >= SCREW_RADIUS * 1.15
      })
    }))
    // Covered positions make the player dig, so later levels lean towards them.
    const depth = (a: Point): number => panels.filter((q, j) => j > i && edgeDistance(level.contours[j], p.x + a.x - q.x, p.y + a.y - q.y) < 0).length
    const ranked = good.map((a, k) => ({ a, rank: k * 0.2 - depth(a) * bury + random() * 0.3 })).sort((m, n) => m.rank - n.rank).map((m) => m.a)
    const kept: Point[] = []
    for (const a of ranked) if (kept.every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= MIN_SCREW_GAP)) kept.push(a)
    return kept
  })
  if (spots.some((list) => !list.length)) return null

  // Two each first, then spread the rest around.
  const counts = spots.map((list) => Math.min(2, list.length))
  let total = counts.reduce((a, b) => a + b, 0)
  while (total < spec.screws) {
    const room = [...counts.keys()].filter((i) => counts[i] < spots[i].length)
    if (!room.length) return null
    counts[room[Math.floor(random() * room.length)]]++
    total++
  }
  while (total > spec.screws) {
    const spare = [...counts.keys()].filter((i) => counts[i] > 1)
    if (!spare.length) return null
    counts[spare[Math.floor(random() * spare.length)]]--
    total--
  }
  panels.forEach((p, i) => {
    p.screws = spots[i].slice(0, counts[i]).map((a) => ({ x: round(a.x), y: round(a.y), colour: 'red' }))
  })
  return panels
}

export function addSpecials(panels: PanelData[], spec: LevelSpec, random: Random): boolean {
  const all = panels.flatMap((p, panel) => p.screws.map((screw) => ({ screw, panel })))
  const plain = (): number[] => shuffled([...all.keys()].filter((i) => !all[i].screw.kind), random)
  for (let n = spec.special?.rusted ?? 0; n > 0; n--) {
    const i = plain().find((k) => panels[all[k].panel].screws.length > 1 && !panels[all[k].panel].screws.some((o) => o.kind === 'rusted'))
    if (i === undefined) return false
    all[i].screw.kind = 'rusted'
  }
  for (let n = spec.special?.locked ?? 0; n > 0; n--) {
    const [i, key] = plain()
    if (key === undefined || all[i].panel === all[key].panel) return false
    all[i].screw.kind = 'locked'
    all[i].screw.key = key
  }
  for (let n = spec.special?.magnetic ?? 0; n > 0; n--) {
    const keys = new Set(all.map((a) => a.screw.key))
    const [a, b] = plain().filter((i) => !keys.has(i))
    if (b === undefined) return false
    all[a].screw.kind = all[b].screw.kind = 'magnetic'
    all[a].screw.pair = b
    all[b].screw.pair = a
  }
  for (const kind of ['bolt', 'hidden'] as const) {
    for (const i of plain().slice(0, spec.special?.[kind] ?? 0)) all[i].screw.kind = kind
  }
  return true
}

/** Deals colours along a real removal order, a few boxes at a time, so that a solution is likely. */
export function paint(panels: PanelData[], spec: LevelSpec, mix: number, random: Random): BoxData[] | null {
  const order: number[] = []
  const level = prepare({ id: 0, panels, boxes: [], open: 1, tray: 999, par: 0, solution: [] })
  let st = begin(level)
  while (st.panels) {
    const options = moves(level, st, 999)
    if (!options.length) return null
    const pick = options[Math.floor(random() * options.length)]
    for (const s of level.screws) if (isOut(pick.next, s.id) && !isOut(st, s.id)) order.push(s.id)
    st = pick.next
  }
  const count = order.length / 3
  const palette = COLOURS.slice(0, spec.colours)
  const colours: Colour[] = []
  while (colours.length < count) colours.push(...shuffled(palette, random))
  const boxes = colours.slice(0, count).map((colour): BoxData => ({ colour, cap: 3 }))
  const deal = boxes.flatMap((b) => [b.colour, b.colour, b.colour])
    .map((colour, i) => ({ colour, at: i + (random() - 0.5) * mix })).sort((a, b) => a.at - b.at)
  const screws = panels.flatMap((p) => p.screws)
  order.forEach((id, i) => (screws[id].colour = deal[i].colour))
  return boxes
}

/** Swaps two screws' colours or two boxes' places. Calling the result swaps them back. */
function nudge(data: LevelData, random: Random): () => void {
  const pick = (n: number): number => Math.floor(random() * n)
  if (random() < 0.35 && data.boxes.length > 1) {
    const i = pick(data.boxes.length)
    const j = pick(data.boxes.length)
    const swap = (): void => void ([data.boxes[i], data.boxes[j]] = [data.boxes[j], data.boxes[i]])
    swap()
    return swap
  }
  const screws = data.panels.flatMap((p) => p.screws)
  const a = screws[pick(screws.length)]
  const b = screws[pick(screws.length)]
  const swap = (): void => void ([a.colour, b.colour] = [b.colour, a.colour])
  swap()
  return swap
}

export interface Built { level: LevelData; rate: number }

/** Lays out a structure, then nudges its colours until the difficulty is right and a solution exists. */
export function generate(id: number, seconds = 12): Built {
  const spec = specFor(id)
  const [low, high] = spec.casual
  const off = (rate: number): number => Math.max(0, low - rate, rate - high)
  let best: Built | null = null
  const stop = Date.now() + seconds * 1000
  for (let attempt = 0; attempt < 4000 && (Date.now() < stop || !best) && !(best && off(best.rate) === 0); attempt++) {
    const random = seeded(id * 7919 + attempt * 104729)
    const panels = buildPanels(spec, id, random)
    if (!panels || !addSpecials(panels, spec, random)) continue
    const boxes = paint(panels, spec, 4 + random() * 30, random)
    if (!boxes) continue
    const data: LevelData = { id, panels, boxes, open: spec.open, tray: spec.tray, par: 0, solution: [] }
    let rate = casualWinRate(prepare(data), spec.tray, 60, random)
    for (let step = 0; step < 160 && off(rate) > 0; step++) {
      const undo = nudge(data, random)
      const next = casualWinRate(prepare(data), spec.tray, 60, random)
      if (off(next) <= off(rate)) rate = next
      else undo()
    }
    const level = prepare(data)
    rate = casualWinRate(level, spec.tray, 400, random)
    if (best && off(rate) >= off(best.rate)) continue
    const found = solve(level, begin(level), spec.tray, 120)
    if (!found) continue
    data.par = found.spares
    data.solution = found.moves
    if (validateLevel(data).length) continue
    best = { level: data, rate }
  }
  if (!best) throw new Error(`Level ${id}: nothing suitable found`)
  return best
}
