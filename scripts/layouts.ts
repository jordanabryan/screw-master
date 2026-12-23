import { BAR, orient, type Point } from '../src/game/logic/geometry'
import type { PanelData, Shape } from '../src/game/logic/types'

export type Blank = Omit<PanelData, 'kind' | 'screws'>

const p = (shape: Shape, x: number, y: number, w: number, h: number, rot = 0, flip = false): Blank => ({ shape, x, y, w, h, ...(rot ? { rot } : {}), ...(flip ? { flip } : {}) })

/** Building blocks for levels. Each one is a small, mostly symmetrical group of panels. */
export const LAYOUTS = {
  shelf: () => [p('rect', 0, 0, 78, 17)],
  shelves: () => [p('rect', 0, -24, 82, 16), p('rect', 0, 24, 82, 16)],
  rows3: () => [p('rect', 0, -42, 88, 16), p('rect', 0, 0, 88, 16), p('rect', 0, 42, 88, 16)],
  rows4: () => [-48, -16, 16, 48].map((y) => p('rect', 0, y, 92, 14)),
  brick: () => [p('rect', -24, -44, 44, 15), p('rect', 24, -44, 44, 15), p('rect', 0, -15, 60, 15), p('rect', -24, 15, 44, 15), p('rect', 24, 15, 44, 15), p('rect', 0, 44, 60, 15)],
  posts: () => [p('rect', -28, 0, 16, 104), p('rect', 28, 0, 16, 104)],
  posts3: () => [p('rect', -36, 0, 15, 112), p('rect', 0, 0, 15, 112), p('rect', 36, 0, 15, 112)],
  stubs: () => [p('rect', -30, -30, 15, 52), p('rect', 30, -30, 15, 52), p('rect', -30, 30, 15, 52), p('rect', 30, 30, 15, 52)],
  cross: () => [p('rect', 0, 0, 108, 15, 50), p('rect', 0, 0, 108, 15, -50)],
  smallCross: () => [p('rect', 0, 0, 74, 14, 45), p('rect', 0, 0, 74, 14, -45)],
  fan: () => [p('rect', 0, 0, 92, 14), p('rect', 0, 0, 92, 14, 60), p('rect', 0, 0, 92, 14, -60)],
  border: () => [p('rect', -40, 0, 14, 116), p('rect', 40, 0, 14, 116), p('rect', 0, -54, 94, 14), p('rect', 0, 54, 94, 14)],
  windmill: () => [p('rect', -14, -34, 62, 15), p('rect', 34, -14, 15, 66), p('rect', 14, 34, 62, 15), p('rect', -34, 14, 15, 66)],
  chevrons: () => [p('rect', -21, -30, 54, 14, -32), p('rect', 21, -30, 54, 14, 32), p('rect', -21, 26, 54, 14, -32), p('rect', 21, 26, 54, 14, 32)],
  roof: () => [p('tri', 0, -34, 90, 52), p('rect', 0, 22, 70, 56)],
  slab: () => [p('rect', 0, 0, 70, 84)],
  bigSlab: () => [p('rect', 0, 0, 90, 108)],
  slabs: () => [p('rect', 0, -30, 82, 46), p('rect', 0, 30, 82, 46)],
  doors: () => [p('rect', -23, 0, 42, 96), p('rect', 23, 0, 42, 96)],
  tiles: () => [p('rect', -24, -30, 40, 50), p('rect', 24, -30, 40, 50), p('rect', -24, 30, 40, 50), p('rect', 24, 30, 40, 50)],
  diamond: () => [p('rect', 0, 0, 60, 60, 45)],
  diamonds: () => [p('rect', 0, -32, 36, 36, 45), p('rect', 0, 32, 36, 36, 45)],
  hub: () => [p('disc', 0, 0, 38, 38)],
  smallHub: () => [p('disc', 0, 0, 24, 24)],
  wheel: () => [p('disc', 0, 0, 74, 74)],
  discs: () => [p('disc', -25, -34, 40, 40), p('disc', 25, 34, 40, 40)],
  discs4: () => [p('disc', -27, -38, 34, 34), p('disc', 27, -38, 34, 34), p('disc', -27, 38, 34, 34), p('disc', 27, 38, 34, 34)],
  hexes: () => [p('hex', 0, -36, 48, 42), p('hex', -24, 14, 48, 42), p('hex', 24, 14, 48, 42)],
  hex: () => [p('hex', 0, 0, 76, 66)],
  ring: () => [p('ring', 0, 0, 84, 84)],
  rings: () => [p('ring', 0, -30, 58, 58), p('ring', 0, 30, 58, 58)],
  frame: () => [p('frame', 0, 0, 92, 116)],
  smallFrame: () => [p('frame', 0, 0, 62, 70)],
  frames: () => [p('frame', 0, -30, 76, 52), p('frame', 0, 30, 76, 52)],
  plus: () => [p('plus', 0, 0, 78, 86)],
  pluses: () => [p('plus', -24, -30, 44, 50), p('plus', 24, 30, 44, 50)],
  corners: () => [p('ell', -26, 34, 42, 52), p('ell', 26, 34, 42, 52, 0, true), p('ell', 26, -34, 42, 52, 180), p('ell', -26, -34, 42, 52, 180, true)],
  tees: () => [p('tee', 0, -32, 72, 52), p('tee', 0, 32, 72, 52, 180)],
  cups: () => [p('cup', 0, 32, 70, 50), p('cup', 0, -32, 70, 50, 180)],
  arrows: () => [p('tri', 0, -34, 70, 46), p('tri', 0, 34, 70, 46, 180)],
  hourglass: () => [p('tri', 0, -32, 80, 56, 180), p('tri', 0, 32, 80, 56)],
  slider: () => [p('rect', -14, 0, 56, 16)],
  sliders: () => [p('rect', -16, -28, 54, 15), p('rect', 16, 28, 54, 15)],
  lift: () => [p('rect', 0, -20, 66, 16)],
} satisfies Record<string, () => Blank[]>
export type LayoutName = keyof typeof LAYOUTS

/** Slides for moving panels, chosen so that the panel stays on the board. */
export const SLIDES: Partial<Record<LayoutName, Array<[number, number]>>> = {
  slider: [[28, 0]], sliders: [[32, 0], [-32, 0]], lift: [[0, 40]], hub: [[0, 34]], smallHub: [[30, 0]], shelf: [[0, 36]],
}

const INSET = 7.5

/** Natural places for screws on a panel, best first, already turned to match it. */
export function anchors(b: Blank): Point[] {
  const x = b.w / 2 - INSET
  const y = b.h / 2 - INSET
  const pts: Point[] = []
  const add = (...list: Array<[number, number]>): void => void pts.push(...list.map(([px, py]) => ({ x: px, y: py })))
  const around = (rx: number, ry: number, n: number, turn: number): void => {
    for (let i = 0; i < n; i++) add([Math.cos(turn + (i / n) * Math.PI * 2) * rx, Math.sin(turn + (i / n) * Math.PI * 2) * ry])
  }
  const mid = BAR / 2
  switch (b.shape) {
    case 'rect':
      if (b.h < 24) add([-x, 0], [x, 0], [0, 0], [-x / 2, 0], [x / 2, 0], [-x * 0.75, 0], [x * 0.75, 0], [-x / 4, 0], [x / 4, 0])
      else if (b.w < 24) add([0, -y], [0, y], [0, 0], [0, -y / 2], [0, y / 2], [0, -y * 0.75], [0, y * 0.75], [0, -y / 4], [0, y / 4])
      else add([-x, -y], [x, y], [x, -y], [-x, y], [0, 0], [0, -y], [0, y], [-x, 0], [x, 0], [-x, -y / 2], [x, y / 2], [x, -y / 2], [-x, y / 2], [-x / 2, -y / 2], [x / 2, y / 2], [x / 2, -y / 2], [-x / 2, y / 2])
      break
    case 'disc':
    case 'hex': {
      const k = b.shape === 'hex' ? 0.86 : 1
      if (b.w < 28) add([-6, 0], [6, 0])
      else around(x * k, y * k, b.shape === 'hex' ? 6 : 4, b.shape === 'hex' ? 0 : Math.PI / 4)
      add([0, 0])
      if (b.w >= 28) around(x * k, y * k, b.shape === 'hex' ? 6 : 4, b.shape === 'hex' ? Math.PI / 6 : 0)
      if (b.w > 60) around(x / 2, y / 2, 4, Math.PI / 4)
      break
    }
    case 'tri':
      add([0, -b.h / 2 + 17], [-b.w / 2 + 17, b.h / 2 - 7.5], [b.w / 2 - 17, b.h / 2 - 7.5], [0, b.h / 2 - 8], [0, 2], [-b.w / 4 + 6, b.h / 2 - 7.5], [b.w / 4 - 6, b.h / 2 - 7.5])
      break
    case 'ring': around(b.w / 2 - mid, b.h / 2 - mid, 8, Math.PI / 4); break
    case 'frame': {
      const fx = b.w / 2 - mid
      const fy = b.h / 2 - mid
      add([-fx, -fy], [fx, fy], [fx, -fy], [-fx, fy], [0, -fy], [0, fy], [-fx, 0], [fx, 0], [-fx / 2, -fy], [fx / 2, fy], [fx / 2, -fy], [-fx / 2, fy], [-fx, -fy / 2], [fx, fy / 2], [fx, -fy / 2], [-fx, fy / 2])
      break
    }
    case 'plus': add([0, -y], [0, y], [-x, 0], [x, 0], [0, 0], [0, -y / 2], [0, y / 2], [-x / 2, 0], [x / 2, 0]); break
    case 'ell': add([-b.w / 2 + mid, -y], [x, b.h / 2 - mid], [-b.w / 2 + mid, b.h / 2 - mid], [-b.w / 2 + mid, 0], [0, b.h / 2 - mid]); break
    case 'tee': add([-x, -b.h / 2 + mid], [x, -b.h / 2 + mid], [0, y], [0, -b.h / 2 + mid], [0, 0], [-x / 2, -b.h / 2 + mid], [x / 2, -b.h / 2 + mid]); break
    case 'cup': add([-b.w / 2 + mid, -y], [b.w / 2 - mid, -y], [0, b.h / 2 - mid], [-b.w / 2 + mid, b.h / 2 - mid], [b.w / 2 - mid, b.h / 2 - mid], [-b.w / 2 + mid, 0], [b.w / 2 - mid, 0]); break
  }
  return pts.map((q) => orient(q, b))
}
