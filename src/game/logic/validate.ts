import { BOARD, edgeDistance, SCREW_RADIUS } from './geometry'
import { isWon, MAX_PANELS, MAX_SCREWS, panelAt, prepare, screwAt } from './rules'
import { replay } from './solver'
import type { LevelData } from './types'

/** Neighbouring screws need to be this far apart to be tapped reliably. */
export const MIN_SCREW_GAP = 10

/** Checks a level's structure, its boxes and its stored solution. Returns every problem found. */
export function validateLevel(data: LevelData): string[] {
  const problems: string[] = []
  const level = prepare(data)
  const { screws, contours } = level
  if (data.panels.length > MAX_PANELS || screws.length > MAX_SCREWS) problems.push('too many pieces')

  const need = new Map<string, number>()
  for (const s of screws) need.set(s.colour, (need.get(s.colour) ?? 0) + 1)
  for (const b of data.boxes) need.set(b.colour, (need.get(b.colour) ?? 0) - b.cap)
  for (const [colour, n] of need) if (n !== 0) problems.push(`${colour} boxes are out by ${n}`)

  for (const s of screws) {
    if (s.kind === 'locked' && (!screws[s.key] || s.key === s.id)) problems.push(`screw ${s.id} has no key`)
    if (s.kind === 'magnetic' && screws[s.pair]?.pair !== s.id) problems.push(`screw ${s.id} has no partner`)
    if (edgeDistance(contours[s.panel], s.x, s.y) > -SCREW_RADIUS) problems.push(`screw ${s.id} hangs off its panel`)
    for (const other of level.held[s.panel]) {
      const o = screws[other]
      if (other > s.id && Math.hypot(o.x - s.x, o.y - s.y) < MIN_SCREW_GAP) problems.push(`screws ${s.id} and ${other} are too close`)
    }
    for (const phase of [0, 1] as const) {
      const at = screwAt(level, s.id, phase)
      for (let j = s.panel + 1; j < data.panels.length; j++) {
        const top = panelAt(data.panels[j], phase)
        const d = edgeDistance(contours[j], at.x - top.x, at.y - top.y)
        // A half-covered screw would leave the player guessing.
        if (d > -SCREW_RADIUS * 0.25 && d < SCREW_RADIUS * 1.1) problems.push(`screw ${s.id} is only half covered by panel ${j}`)
      }
    }
  }
  data.panels.forEach((p, i) => {
    if (!p.screws.length) problems.push(`panel ${i} has no screws`)
    for (const phase of [0, 1] as const) {
      const at = panelAt(p, phase)
      if (contours[i][0].some((c) => Math.abs(c.x + at.x) > BOARD.w / 2 || Math.abs(c.y + at.y) > BOARD.h / 2)) problems.push(`panel ${i} leaves the board`)
    }
  })

  const end = replay(level, data.solution, data.tray)
  if (!end || !isWon(end)) problems.push('the stored solution does not work')
  else if (end.spares !== data.par) problems.push(`par is ${data.par} but the solution uses ${end.spares}`)
  return problems
}
