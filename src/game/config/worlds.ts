export type BoardStyle = 'bench' | 'plywood' | 'plate' | 'lab' | 'blueprint' | 'candy' | 'velvet'

/** Everything that changes the look of a level. The puzzle never depends on it. */
export interface Look {
  /** Wall behind the board, top and bottom. */
  wall: [string, string]
  board: BoardStyle
  boardTone: string
  frame: string
  woods: string[]
  metals: string[]
}

export interface World {
  id: number
  name: string
  tagline: string
  look: Look
}

export const LEVELS_PER_WORLD = 8

export const WORLDS: World[] = [
  { id: 1, name: 'Workshop', tagline: 'Learn the tools of the trade', look: { wall: ['#6b8f8a', '#38544f'], board: 'bench', boardTone: '#3f6b5c', frame: '#8a5a33', woods: ['#d9a05b', '#c17f42', '#e6bd80', '#a5622f'], metals: ['#b9c2c9', '#9fb0bb'] } },
  { id: 2, name: 'Construction Site', tagline: 'Heavy plates and capped screws', look: { wall: ['#f4b254', '#c46a26'], board: 'plywood', boardTone: '#7d7466', frame: '#e0a020', woods: ['#e2b273', '#cc9150', '#b87537'], metals: ['#c3c8cc', '#a4adb5', '#d9b45c'] } },
  { id: 3, name: 'Machine Factory', tagline: 'Rust, locks and moving parts', look: { wall: ['#7c8794', '#37414d'], board: 'plate', boardTone: '#4c5661', frame: '#b5482e', woods: ['#c98f55', '#a86b38'], metals: ['#b4bec8', '#8fa0b0', '#c99a72', '#a9b7a8'] } },
  { id: 4, name: 'Engineering Lab', tagline: 'Glass and magnets', look: { wall: ['#bfe6ee', '#5fa3b8'], board: 'lab', boardTone: '#e4eff2', frame: '#2b7f96', woods: ['#dcb98a', '#c79c67'], metals: ['#9fb4c4', '#7f9db3', '#b7a8cc', '#8dbcb7'] } },
  { id: 5, name: 'Mega Structures', tagline: 'Every trick, forty floors up', look: { wall: ['#3b4f8f', '#141c3f'], board: 'blueprint', boardTone: '#1f4a94', frame: '#e8edf7', woods: ['#d79a58', '#b9743c', '#e7bd82'], metals: ['#b6c3d6', '#90a4c2', '#d49a78'] } },
]

/** Cosmetic themes from the shop replace the look of every environment. */
export const THEME_IDS = ['site', 'candy', 'midnight', 'gold'] as const
export type ThemeId = (typeof THEME_IDS)[number]
export const THEMES: Array<{ id: ThemeId; name: string; about: string; price: number; look: Look | null }> = [
  { id: 'site', name: 'On location', about: 'Each environment keeps its own look', price: 0, look: null },
  { id: 'candy', name: 'Sweet shop', about: 'Sugared boards on a pastel wall', price: 400, look: { wall: ['#ffc9dd', '#f08bb4'], board: 'candy', boardTone: '#fff1e6', frame: '#ff8fb8', woods: ['#f6c9a8', '#e8a9a0', '#f8dfb4', '#c58a6b'], metals: ['#c9dff5', '#d9cdf3', '#c4ecd9'] } },
  { id: 'midnight', name: 'Midnight shift', about: 'Dark timber under low light', price: 700, look: { wall: ['#2d2350', '#0d0b1e'], board: 'velvet', boardTone: '#241d42', frame: '#6a55b8', woods: ['#7a5a6e', '#5d4562', '#94707a'], metals: ['#7d86ad', '#6b7299', '#8f83b5'] } },
  { id: 'gold', name: 'Gold reserve', about: 'Walnut, brass and green baize', price: 1200, look: { wall: ['#8a6a2c', '#3a260d'], board: 'velvet', boardTone: '#15503a', frame: '#e0b040', woods: ['#7d4a26', '#643617', '#96602f'], metals: ['#e6c260', '#d2a33c', '#f0d98c'] } },
]

export const worldOfLevel = (level: number): World => WORLDS[Math.max(1, Math.min(WORLDS.length, Math.ceil(level / LEVELS_PER_WORLD))) - 1]
export const firstLevelOf = (world: number): number => (world - 1) * LEVELS_PER_WORLD + 1
export const TOTAL_LEVELS = WORLDS.length * LEVELS_PER_WORLD
export const lookFor = (world: World, theme: ThemeId): Look => THEMES.find((t) => t.id === theme)?.look ?? world.look
