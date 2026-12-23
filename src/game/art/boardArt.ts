import { TONES } from '../config/palette'
import type { BoardStyle, Look } from '../config/worlds'
import { seeded } from '../logic/random'
import type { Colour } from '../logic/types'
import { gradient, roundRect, shade, softShadow, type Ctx } from './canvas'
import { drawDrive } from './screwArt'

/** Fills the whole screen behind the board. */
export function drawWall(ctx: Ctx, w: number, h: number, look: Look): void {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, look.wall)
  ctx.fillRect(0, 0, w, h)
  // Wide boards across the wall, then a pool of light over the work.
  const plank = w / 5
  for (let x = 0; x < w; x += plank) {
    ctx.fillStyle = 'rgba(0,0,0,.07)'
    ctx.fillRect(x, 0, Math.max(1, w * 0.004), h)
    ctx.fillStyle = 'rgba(255,255,255,.05)'
    ctx.fillRect(x + w * 0.004, 0, Math.max(1, w * 0.004), h)
  }
  const glow = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, h * 0.62)
  glow.addColorStop(0, 'rgba(255,248,225,.3)')
  glow.addColorStop(0.55, 'rgba(255,248,225,0)')
  glow.addColorStop(1, 'rgba(0,0,0,.34)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
}

function surface(ctx: Ctx, style: BoardStyle, tone: string, w: number, h: number, u: number): void {
  const random = seeded(41)
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, [shade(tone, 0.1), tone, shade(tone, -0.14)])
  ctx.fillRect(0, 0, w, h)
  const grid = (step: number, colour: string, width: number): void => {
    ctx.strokeStyle = colour
    ctx.lineWidth = Math.max(1, width * u)
    ctx.beginPath()
    for (let x = (w / 2) % (step * u); x < w; x += step * u) ctx.moveTo(x, 0), ctx.lineTo(x, h)
    for (let y = (h / 2) % (step * u); y < h; y += step * u) ctx.moveTo(0, y), ctx.lineTo(w, y)
    ctx.stroke()
  }
  if (style === 'bench') {
    // A cutting mat.
    grid(4, 'rgba(255,255,255,.07)', 0.15)
    grid(20, 'rgba(255,255,255,.2)', 0.25)
  } else if (style === 'blueprint' || style === 'lab') {
    const ink = style === 'lab' ? 'rgba(43,127,150,' : 'rgba(255,255,255,'
    grid(5, `${ink}.12)`, 0.15)
    grid(25, `${ink}.3)`, 0.3)
    ctx.strokeStyle = `${ink}.28)`
    for (const r of [22, 44]) {
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, r * u, 0, Math.PI * 2)
      ctx.stroke()
    }
  } else if (style === 'plate') {
    // Raised tread.
    for (let row = 0, y = 0; y < h + 6 * u; y += 5 * u, row++) for (let x = row % 2 ? 0 : 5 * u; x < w + 6 * u; x += 10 * u) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(row % 2 ? 0.7 : -0.7)
      for (const [colour, dy] of [['rgba(0,0,0,.3)', 0.4], ['rgba(255,255,255,.13)', 0]] as const) {
        ctx.fillStyle = colour
        ctx.beginPath()
        ctx.ellipse(0, dy * u, 2.4 * u, 0.75 * u, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  } else if (style === 'plywood') {
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'
      ctx.beginPath()
      ctx.ellipse(random() * w, random() * h, (0.4 + random() * 1.4) * u, (0.3 + random()) * u, random() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (style === 'candy') {
    ctx.fillStyle = 'rgba(255,140,185,.16)'
    for (let x = -h; x < w; x += 16 * u) {
      ctx.beginPath()
      ctx.moveTo(x, h)
      ctx.lineTo(x + h, 0)
      ctx.lineTo(x + h + 8 * u, 0)
      ctx.lineTo(x + 8 * u, h)
      ctx.fill()
    }
  } else {
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'
      ctx.fillRect(random() * w, random() * h, 0.5 * u, 0.5 * u)
    }
  }
}

/** The framed backing board, drawn from the top left. */
export function drawBoard(ctx: Ctx, w: number, h: number, u: number, look: Look): void {
  const rim = 2.6 * u
  roundRect(ctx, 0, 1.6 * u, w, h - 1.6 * u, 6 * u)
  ctx.fillStyle = shade(look.frame, -0.5)
  ctx.fill()
  roundRect(ctx, 0, 0, w, h - 1.6 * u, 6 * u)
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, [shade(look.frame, 0.25), look.frame, shade(look.frame, -0.2)])
  ctx.fill()
  ctx.save()
  roundRect(ctx, rim, rim, w - rim * 2, h - 1.6 * u - rim * 2, 4 * u)
  ctx.clip()
  surface(ctx, look.board, look.boardTone, w, h, u)
  // Inner shade cast by the frame.
  ctx.lineWidth = 3 * u
  for (const k of [1, 0.6, 0.3]) {
    ctx.lineWidth = 5 * u * k
    ctx.strokeStyle = 'rgba(0,0,0,.13)'
    roundRect(ctx, rim, rim, w - rim * 2, h - 1.6 * u - rim * 2, 4 * u)
    ctx.stroke()
  }
  ctx.restore()
}

/** Where each space in a box sits, as a fraction of its width. */
export const slotX = (index: number, cap: number): number => (index + 1) / (cap + 1) + (index - (cap - 1) / 2) * 0.035

export function drawBox(ctx: Ctx, colour: Colour, cap: number, w: number, h: number, r: number): void {
  const { face, light, dark } = TONES[colour]
  const lip = h * 0.13
  roundRect(ctx, 0, lip, w, h - lip, h * 0.2)
  ctx.fillStyle = dark
  ctx.fill()
  roundRect(ctx, 0, 0, w, h - lip, h * 0.2)
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, [light, face, face])
  ctx.fill()
  roundRect(ctx, h * 0.09, h * 0.09, w - h * 0.18, h - lip - h * 0.18, h * 0.13)
  ctx.fillStyle = shade(dark, -0.15)
  ctx.fill()
  for (let i = 0; i < cap; i++) {
    const x = w * slotX(i, cap)
    const y = (h - lip) / 2
    ctx.beginPath()
    ctx.arc(x, y, r * 1.12, 0, Math.PI * 2)
    ctx.fillStyle = shade(dark, -0.5)
    ctx.fill()
    ctx.lineWidth = r * 0.1
    ctx.strokeStyle = shade(face, 0, 0.7)
    ctx.stroke()
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.6
    drawDrive(ctx, colour, r * 0.95, face)
    ctx.restore()
  }
}

export function drawLid(ctx: Ctx, colour: Colour, w: number, h: number): void {
  const { face, light, dark } = TONES[colour]
  const lip = h * 0.13
  roundRect(ctx, 0, 0, w, h - lip, h * 0.2)
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, [light, face, shade(face, -0.12)])
  ctx.fill()
  ctx.lineWidth = h * 0.05
  ctx.strokeStyle = shade(dark, 0, 0.55)
  roundRect(ctx, h * 0.1, h * 0.1, w - h * 0.2, h - lip - h * 0.2, h * 0.12)
  ctx.stroke()
  ctx.lineWidth = h * 0.13
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(w / 2 - h * 0.2, h * 0.44)
  ctx.lineTo(w / 2 - h * 0.05, h * 0.6)
  ctx.lineTo(w / 2 + h * 0.22, h * 0.28)
  ctx.stroke()
}

/** The steel tray for spare screws. */
export function drawTray(ctx: Ctx, w: number, h: number, slots: number, pitch: number, left: number, r: number): void {
  roundRect(ctx, 0, h * 0.08, w, h * 0.92, h * 0.28)
  ctx.fillStyle = '#4d545e'
  ctx.fill()
  roundRect(ctx, 0, 0, w, h * 0.92, h * 0.28)
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, ['#eef2f5', '#b3bdc6', '#dfe5ea', '#98a3ae'])
  ctx.fill()
  for (let i = 0; i < slots; i++) {
    ctx.beginPath()
    ctx.arc(left + pitch * (i + 0.5), h * 0.46, r * 1.14, 0, Math.PI * 2)
    ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#4a525d', '#7a848f'])
    ctx.fill()
    ctx.lineWidth = r * 0.12
    ctx.strokeStyle = 'rgba(255,255,255,.75)'
    ctx.stroke()
  }
}

export function drawMiniBox(ctx: Ctx, colour: Colour, size: number): void {
  const { face, light, dark } = TONES[colour]
  roundRect(ctx, 0, size * 0.1, size, size * 0.9, size * 0.24)
  ctx.fillStyle = dark
  ctx.fill()
  roundRect(ctx, 0, 0, size, size * 0.9, size * 0.24)
  ctx.fillStyle = gradient(ctx, 0, 0, 0, size, [light, face])
  ctx.fill()
  ctx.save()
  ctx.translate(size / 2, size * 0.45)
  drawDrive(ctx, colour, size * 0.36)
  ctx.restore()
}

export function drawBlob(ctx: Ctx, size: number): void {
  softShadow(ctx, size * 0.22, 0.6, (offset) => {
    ctx.beginPath()
    ctx.arc(size / 2 + offset, size / 2, size * 0.26, 0, Math.PI * 2)
    ctx.fill()
  })
}
