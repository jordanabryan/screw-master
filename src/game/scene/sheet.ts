import Phaser from 'phaser'
import type { Ctx } from '../art/canvas'

export interface Sprite {
  name: string
  /** Size in device pixels. */
  w: number
  h: number
  /** Drawn with the origin at the sprite's centre, or its top left when `corner` is set. */
  draw: (ctx: Ctx) => void
  corner?: boolean
}

const GAP = 2

/** Packs small sprites into one texture so that screws and boxes draw together. */
export function buildSheet(textures: Phaser.Textures.TextureManager, key: string, sprites: Sprite[]): void {
  if (textures.exists(key)) return
  const width = 1024
  let x = 0
  let y = 0
  let row = 0
  const placed = [...sprites].sort((a, b) => b.h - a.h).map((s) => {
    const w = Math.ceil(s.w)
    const h = Math.ceil(s.h)
    if (x + w > width) {
      x = 0
      y += row + GAP
      row = 0
    }
    const at = { s, x, y, w, h }
    x += w + GAP
    row = Math.max(row, h)
    return at
  })
  const page = textures.createCanvas(key, width, y + row)!
  for (const { s, x: left, y: top, w, h } of placed) {
    page.context.save()
    page.context.translate(left + (s.corner ? 0 : w / 2), top + (s.corner ? 0 : h / 2))
    s.draw(page.context)
    page.context.restore()
    page.add(s.name, 0, left, top, w, h)
  }
  page.refresh()
  page.setFilter(Phaser.Textures.FilterMode.LINEAR)
}

/** A texture of its own, for art that is too large or too specific to share. Kept until the next full redraw. */
export function paint(textures: Phaser.Textures.TextureManager, key: string, w: number, h: number, draw: (ctx: Ctx) => void): string {
  if (textures.exists(key)) return key
  const texture = textures.createCanvas(key, Math.ceil(w), Math.ceil(h))!
  draw(texture.context)
  texture.refresh()
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR)
  return key
}
