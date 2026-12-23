import type { PanelKind, ScrewKind } from '../src/game/logic/types'
import type { LayoutName } from './layouts'

export interface LevelSpec {
  /** Bottom to top. A trailing "*" makes the group slide. */
  layers: Array<LayoutName | `${LayoutName}*`>
  screws: number
  colours: number
  open: number
  tray: number
  /** Range for the share of games a casual player wins, from 0 to 1. */
  casual: [number, number]
  /** How many panels are made from each special material; the rest are the environment's default. */
  panels?: Partial<Record<PanelKind, number>>
  /** Special screws. Magnetic counts pairs. */
  special?: Partial<Record<Exclude<ScrewKind, 'standard'>, number>>
}

const s = (layers: string, screws: number, colours: number, open: number, tray: number, casual: [number, number], panels: LevelSpec['panels'] = {}, special: LevelSpec['special'] = {}): LevelSpec =>
  ({ layers: layers.split(' ') as LevelSpec['layers'], screws, colours, open, tray, casual, panels, special })

export const SPECS: LevelSpec[] = [
  // 1. Workshop: wood, overlaps and the spare tray. Bolts arrive at level 5.
  s('shelf', 3, 1, 1, 5, [1, 1]),
  s('shelves posts', 9, 2, 2, 5, [0.99, 1]),
  s('cross hub', 9, 3, 2, 5, [0.95, 1]),
  s('posts rows3', 15, 3, 2, 5, [0.85, 1]),
  s('slab smallCross hub', 15, 3, 2, 4, [0.7, 0.95], {}, { bolt: 1 }),
  s('stubs shelves diamond', 18, 4, 2, 4, [0.6, 0.9], {}, { bolt: 1 }),
  s('roof cross', 15, 4, 2, 4, [0.5, 0.85], {}, { bolt: 2 }),
  s('border fan hub', 24, 4, 2, 4, [0.4, 0.75], {}, { bolt: 2 }),
  // 2. Construction site: metal, heavy panels (10) and capped screws (12).
  s('tiles border', 21, 4, 2, 5, [0.6, 0.9], { metal: 3 }),
  s('slabs posts shelf', 18, 4, 2, 5, [0.5, 0.85], { metal: 2, heavy: 1 }),
  s('brick posts', 21, 5, 2, 4, [0.4, 0.75], { metal: 3, heavy: 1 }, { bolt: 1 }),
  s('frame cross hub', 18, 4, 2, 4, [0.4, 0.75], { metal: 2 }, { hidden: 3 }),
  s('corners plus smallCross', 21, 5, 2, 4, [0.35, 0.7], { metal: 2 }, { hidden: 3, bolt: 1 }),
  s('doors rows3', 24, 5, 2, 4, [0.3, 0.65], { metal: 2, heavy: 2 }, { hidden: 3 }),
  s('rows4 chevrons hub', 27, 5, 2, 4, [0.25, 0.6], { metal: 3, heavy: 1 }, { bolt: 2, hidden: 2 }),
  s('bigSlab stubs windmill', 27, 5, 2, 4, [0.15, 0.5], { metal: 3, heavy: 2 }, { bolt: 2, hidden: 3 }),
  // 3. Machine factory: rust (17), locks (19) and moving panels (21).
  s('wheel cross smallHub', 18, 4, 2, 5, [0.4, 0.8], { wood: 1 }, { rusted: 2 }),
  s('discs4 frame plus', 27, 5, 2, 5, [0.3, 0.65], { wood: 2, heavy: 1 }, { rusted: 3, bolt: 1 }),
  s('slabs ring', 18, 5, 2, 4, [0.35, 0.7], { wood: 1 }, { locked: 1 }),
  s('hexes posts3', 24, 5, 2, 4, [0.25, 0.6], { wood: 2 }, { locked: 1, rusted: 2 }),
  s('slab shelves cross slider*', 21, 5, 2, 4, [0.3, 0.65], { wood: 1 }, {}),
  s('tees diamonds sliders*', 21, 5, 2, 4, [0.25, 0.55], { wood: 1 }, { rusted: 1, bolt: 1 }),
  s('tiles border hub*', 30, 6, 2, 4, [0.18, 0.45], { wood: 2, heavy: 1 }, { locked: 1, rusted: 2, hidden: 2 }),
  s('wheel windmill lift*', 24, 6, 2, 4, [0.1, 0.35], { wood: 2, heavy: 1 }, { locked: 2, rusted: 2, bolt: 2 }),
  // 4. Engineering lab: glass (25) and magnets (27).
  s('pluses slabs hub', 21, 5, 2, 5, [0.35, 0.7], { glass: 2 }),
  s('frame hex smallCross', 21, 5, 2, 5, [0.3, 0.6], { glass: 2, wood: 1 }, { rusted: 1, bolt: 1 }),
  s('corners diamond shelf', 21, 5, 2, 4, [0.25, 0.6], { glass: 1 }, { magnetic: 1 }),
  s('rings doors hub', 24, 6, 2, 4, [0.2, 0.5], { glass: 2 }, { magnetic: 1, hidden: 2 }),
  s('cups posts wheel', 24, 6, 2, 4, [0.15, 0.45], { glass: 2, heavy: 1 }, { magnetic: 1, locked: 1 }),
  s('tiles ring sliders*', 30, 6, 2, 4, [0.12, 0.4], { glass: 3 }, { magnetic: 2, bolt: 1 }),
  s('hourglass frames cross', 30, 6, 2, 4, [0.1, 0.35], { glass: 2, heavy: 1 }, { magnetic: 1, locked: 1, rusted: 2, hidden: 2 }),
  s('discs4 slab stubs hub*', 33, 6, 2, 4, [0.05, 0.25], { glass: 2, heavy: 1 }, { magnetic: 2, locked: 1, bolt: 2 }),
  // 5. Mega structures: everything together, on bigger builds with three boxes open.
  s('tiles rows3 fan', 36, 7, 3, 5, [0.2, 0.5], { glass: 2, metal: 3, heavy: 1 }, { rusted: 2, hidden: 3 }),
  s('border doors diamonds slider*', 36, 7, 3, 5, [0.15, 0.45], { glass: 2, metal: 3, heavy: 1 }, { magnetic: 1, bolt: 2 }),
  s('brick posts3 hexes', 39, 7, 3, 4, [0.12, 0.4], { glass: 2, metal: 4, heavy: 1 }, { locked: 2, rusted: 3, hidden: 2 }),
  s('frame chevrons slabs plus', 36, 7, 3, 4, [0.1, 0.35], { glass: 2, metal: 3, heavy: 1 }, { magnetic: 2, bolt: 2, locked: 1 }),
  s('discs4 rows4 windmill hub*', 42, 8, 3, 4, [0.08, 0.3], { glass: 3, metal: 4, heavy: 2 }, { rusted: 3, hidden: 3, bolt: 2 }),
  s('corners tiles cross ring', 42, 8, 3, 4, [0.06, 0.25], { glass: 2, metal: 4, heavy: 2 }, { magnetic: 2, locked: 2, rusted: 2 }),
  s('bigSlab border hexes sliders*', 42, 8, 3, 4, [0.04, 0.2], { glass: 3, metal: 4, heavy: 2 }, { magnetic: 1, locked: 2, bolt: 3, hidden: 3 }),
  s('border doors windmill plus lift*', 48, 8, 3, 4, [0.02, 0.15], { glass: 3, metal: 5, heavy: 2 }, { magnetic: 2, locked: 2, rusted: 3, bolt: 2, hidden: 3 }),
]

/** Daily challenges reuse the busier builds with fresh screws, colours and boxes. */
export const DAILY_COUNT = 21
const dailySpec = (i: number): LevelSpec => {
  const spec = SPECS[12 + ((i * 5) % 26)]
  return { ...spec, casual: [0.1, 0.5] }
}
/** Daily challenges are numbered from 101. */
export const DAILY = 100
export const specFor = (id: number): LevelSpec => (id > DAILY ? dailySpec(id - DAILY - 1) : SPECS[id - 1])
