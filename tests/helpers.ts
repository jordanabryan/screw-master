import type { LevelData, PanelData, ScrewData } from '@/game/logic/types'

export const screw = (x: number, colour: ScrewData['colour'], more: Partial<ScrewData> = {}): ScrewData => ({ x, y: 0, colour, ...more })
export const plank = (y: number, screws: ScrewData[], more: Partial<PanelData> = {}): PanelData => ({ shape: 'rect', kind: 'wood', x: 0, y, w: 80, h: 16, screws, ...more })
export const level = (panels: PanelData[], more: Partial<LevelData> = {}): LevelData => ({ id: 0, panels, boxes: [], open: 1, tray: 3, par: 0, solution: [], ...more })
