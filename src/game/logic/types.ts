export const COLOURS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink', 'teal'] as const
export type Colour = (typeof COLOURS)[number]

/**
 * standard  comes straight out
 * bolt      takes two spaces in the spare tray
 * hidden    wears a cap that has to be popped off to see its colour
 * locked    needs the screw carrying its key to be removed first
 * magnetic  comes out together with its partner
 * rusted    only turns once it is the last screw in its panel
 */
export const SCREW_KINDS = ['standard', 'bolt', 'hidden', 'locked', 'magnetic', 'rusted'] as const
export type ScrewKind = (typeof SCREW_KINDS)[number]

/** Glass shows what is behind it. Heavy panels cannot be unscrewed while anything rests on them. */
export const PANEL_KINDS = ['wood', 'metal', 'glass', 'heavy'] as const
export type PanelKind = (typeof PANEL_KINDS)[number]

export const SHAPES = ['rect', 'disc', 'hex', 'tri', 'ring', 'frame', 'plus', 'ell', 'tee', 'cup'] as const
export type Shape = (typeof SHAPES)[number]

export const POWER_UPS = ['hint', 'undo', 'extra', 'auto', 'crowbar'] as const
export type PowerUp = (typeof POWER_UPS)[number]

/** Level coordinates put (0, 0) at the board's centre, with y pointing down. */
export interface ScrewData {
  /** Position relative to the panel's centre, already rotated. */
  x: number
  y: number
  colour: Colour
  kind?: ScrewKind
  /** Locked screws: index of the screw that carries the key. */
  key?: number
  /** Magnetic screws: index of the partner. */
  pair?: number
}

export interface PanelData {
  shape: Shape
  kind: PanelKind
  x: number
  y: number
  w: number
  h: number
  /** Degrees. */
  rot?: number
  flip?: boolean
  /** Moving panels slide by this much and back again, once per screw removed. */
  move?: [number, number]
  screws: ScrewData[]
}

export interface BoxData {
  colour: Colour
  cap: number
}

/** Panels are listed from the bottom of the structure to the top. Screws are numbered in panel order. */
export interface LevelData {
  id: number
  panels: PanelData[]
  /** Boxes in the order they open. */
  boxes: BoxData[]
  /** How many boxes are open at once. */
  open: number
  tray: number
  /** Screws sent through the spare tray by the intended solution. */
  par: number
  /** Screws in removal order. A magnetic pair is listed once. */
  solution: number[]
}
