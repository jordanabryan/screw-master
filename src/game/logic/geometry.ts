import type { PanelData } from './types'

export interface Point { x: number; y: number }
/** The outline, followed by any cut-outs. */
export type Contours = Point[][]

export const BOARD = { w: 100, h: 128 } as const
export const SCREW_RADIUS = 4.2

const box = (w: number, h: number): Point[] => [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }, { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }]
const oval = (w: number, h: number, sides: number, turn = 0): Point[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2
    return { x: (Math.cos(a) * w) / 2, y: (Math.sin(a) * h) / 2 }
  })

/** Thickness of the bars that make up rings, frames and lettered shapes. */
export const BAR = 13

function base({ shape, w, h }: PanelData): Contours {
  const x = w / 2
  const y = h / 2
  const t = BAR
  switch (shape) {
    case 'rect': return [box(w, h)]
    case 'disc': return [oval(w, h, 40)]
    case 'hex': return [oval(w, h, 6)]
    case 'tri': return [[{ x: 0, y: -y }, { x, y }, { x: -x, y }]]
    case 'ring': return [oval(w, h, 40), oval(w - t * 2, h - t * 2, 40)]
    case 'frame': return [box(w, h), box(w - t * 2, h - t * 2)]
    case 'plus': {
      const k = t / 2
      return [[{ x: -k, y: -y }, { x: k, y: -y }, { x: k, y: -k }, { x, y: -k }, { x, y: k }, { x: k, y: k }, { x: k, y }, { x: -k, y }, { x: -k, y: k }, { x: -x, y: k }, { x: -x, y: -k }, { x: -k, y: -k }]]
    }
    case 'ell': return [[{ x: -x, y: -y }, { x: -x + t, y: -y }, { x: -x + t, y: y - t }, { x, y: y - t }, { x, y }, { x: -x, y }]]
    case 'tee': return [[{ x: -x, y: -y }, { x, y: -y }, { x, y: -y + t }, { x: t / 2, y: -y + t }, { x: t / 2, y }, { x: -t / 2, y }, { x: -t / 2, y: -y + t }, { x: -x, y: -y + t }]]
    case 'cup': return [[{ x: -x, y: -y }, { x: -x + t, y: -y }, { x: -x + t, y: y - t }, { x: x - t, y: y - t }, { x: x - t, y: -y }, { x, y: -y }, { x, y }, { x: -x, y }]]
  }
}

/** Turns a point from the shape's own axes to the way the panel sits on the board. */
export function orient(p: Point, panel: Pick<PanelData, 'rot' | 'flip'>): Point {
  const a = ((panel.rot ?? 0) * Math.PI) / 180
  const x = panel.flip ? -p.x : p.x
  return { x: x * Math.cos(a) - p.y * Math.sin(a), y: x * Math.sin(a) + p.y * Math.cos(a) }
}

/** The panel's outline relative to its centre. */
export const contoursOf = (panel: PanelData): Contours => base(panel).map((ring) => ring.map((p) => orient(p, panel)))
export const isRound = (panel: PanelData): boolean => panel.shape === 'disc' || panel.shape === 'ring'

export function contains(contours: Contours, x: number, y: number): boolean {
  let inside = false
  for (const ring of contours) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i]
      const b = ring[j]
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
    }
  }
  return inside
}

/** Distance from a point to the edge: negative inside the panel, positive outside it. */
export function edgeDistance(contours: Contours, x: number, y: number): number {
  let best = Infinity
  for (const ring of contours) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j]
      const dx = ring[i].x - a.x
      const dy = ring[i].y - a.y
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
      best = Math.min(best, Math.hypot(x - a.x - dx * t, y - a.y - dy * t))
    }
  }
  return contains(contours, x, y) ? -best : best
}

const side = (a: Point, b: Point, c: Point): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

/** Whether two panels touch, where `dx, dy` is the position of `b` relative to `a`. */
export function overlaps(a: Contours, b: Contours, dx: number, dy: number): boolean {
  const moved = b.map((ring) => ring.map((p) => ({ x: p.x + dx, y: p.y + dy })))
  if (contains(a, moved[0][0].x, moved[0][0].y) || contains(moved, a[0][0].x, a[0][0].y)) return true
  for (const r of a) for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    for (const q of moved) for (let k = 0, l = q.length - 1; k < q.length; l = k++)
      if (side(r[j], r[i], q[l]) * side(r[j], r[i], q[k]) < 0 && side(q[l], q[k], r[j]) * side(q[l], q[k], r[i]) < 0) return true
  return false
}
