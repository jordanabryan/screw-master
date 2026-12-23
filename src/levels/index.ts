import { LEVELS_PER_WORLD } from '@/game/config/worlds'
import { hash, seeded, shuffled } from '@/game/logic/random'
import { COLOURS, type Colour, type LevelData } from '@/game/logic/types'

const files = import.meta.glob<LevelData[]>('./*.json', { import: 'default' })
const load = (name: 'levels' | 'daily'): Promise<LevelData[]> => files[`./${name}.json`]()

export async function loadLevel(id: number): Promise<LevelData> {
  const level = (await load('levels')).find((l) => l.id === id)
  if (!level) throw new Error(`Level ${id} is missing`)
  return level
}

/** The last level of an environment, used as its picture. */
export const loadShowpiece = (world: number): Promise<LevelData> => loadLevel(world * LEVELS_PER_WORLD)

/** Mirroring and recolouring change how a level looks but not how it plays, so its solution still holds. */
export function disguise(level: LevelData, mirror: boolean, seed: number): LevelData {
  const palette = shuffled(COLOURS, seeded(seed))
  const recolour = (c: Colour): Colour => palette[COLOURS.indexOf(c)]
  const side = mirror ? -1 : 1
  return {
    ...level,
    boxes: level.boxes.map((b) => ({ ...b, colour: recolour(b.colour) })),
    panels: level.panels.map((p) => ({
      ...p, x: p.x * side, rot: (p.rot ?? 0) * side, flip: mirror !== (p.flip ?? false),
      ...(p.move ? { move: [p.move[0] * side, p.move[1]] as [number, number] } : {}),
      screws: p.screws.map((s) => ({ ...s, x: s.x * side, colour: recolour(s.colour) })),
    })),
  }
}

/** The same verified puzzle for everyone on a given day, without needing a server. */
export async function loadDaily(day: string): Promise<LevelData> {
  const pool = await load('daily')
  const number = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
  return disguise(pool[number % pool.length], Math.floor(number / pool.length) % 2 === 1, hash(day))
}
