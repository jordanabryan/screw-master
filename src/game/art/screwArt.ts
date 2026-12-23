import { TONES } from '../config/palette'
import type { Colour, ScrewKind } from '../logic/types'
import { gradient, shade, type Ctx } from './canvas'

const TAU = Math.PI * 2

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
}

function polygon(ctx: Ctx, r: number, sides: number, turn = 0): void {
  ctx.beginPath()
  for (let i = 0; i < sides; i++) ctx.lineTo(Math.cos(turn + (i / sides) * TAU) * r, Math.sin(turn + (i / sides) * TAU) * r)
  ctx.closePath()
}

/** Each colour also has its own drive shape, so the puzzle never relies on colour alone. */
function drivePath(ctx: Ctx, colour: Colour, r: number): void {
  const bar = (w: number, h: number): void => ctx.rect(-w / 2, -h / 2, w, h)
  switch (colour) {
    case 'red':
      ctx.beginPath()
      bar(r * 1.15, r * 0.34)
      bar(r * 0.34, r * 1.15)
      break
    case 'blue':
      ctx.beginPath()
      bar(r * 1.3, r * 0.34)
      break
    case 'yellow': polygon(ctx, r * 0.56, 6); break
    case 'green': polygon(ctx, r * 0.6, 4, Math.PI / 4); break
    case 'orange': polygon(ctx, r * 0.66, 3, -Math.PI / 2); break
    case 'purple':
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const k = i % 2 ? r * 0.3 : r * 0.66
        ctx.lineTo(Math.cos((i / 10) * TAU - Math.PI / 2) * k, Math.sin((i / 10) * TAU - Math.PI / 2) * k)
      }
      ctx.closePath()
      break
    case 'pink':
      ctx.beginPath()
      for (const x of [-0.3, 0.3]) {
        ctx.moveTo(x * r + r * 0.2, 0)
        ctx.arc(x * r, 0, r * 0.2, 0, TAU)
      }
      break
    case 'teal':
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.58, 0, TAU)
      ctx.arc(0, 0, r * 0.27, 0, TAU, true)
      break
  }
}

export function drawDrive(ctx: Ctx, colour: Colour, r: number, fill = shade(TONES[colour].dark, -0.35)): void {
  ctx.save()
  ctx.translate(0, r * 0.07)
  ctx.fillStyle = 'rgba(255,255,255,.5)'
  drivePath(ctx, colour, r)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = fill
  drivePath(ctx, colour, r)
  ctx.fill()
}

/** The head without its drive, which is drawn separately so it can spin under fixed light. */
export function drawHead(ctx: Ctx, colour: Colour, r: number, bolt: boolean): void {
  const { face, light, dark } = TONES[colour]
  ctx.save()
  if (bolt) {
    // Washer and hexagonal head.
    circle(ctx, 0, r * 0.1, r * 1.24)
    ctx.fillStyle = '#4b5058'
    ctx.fill()
    circle(ctx, 0, 0, r * 1.22)
    ctx.fillStyle = gradient(ctx, -r, -r, r, r, ['#f4f7fa', '#a3adb8', '#dde3e9', '#7e8893'])
    ctx.fill()
    ctx.save()
    ctx.translate(0, r * 0.12)
    polygon(ctx, r * 1.08, 6, Math.PI / 6)
    ctx.fillStyle = dark
    ctx.fill()
    ctx.restore()
    polygon(ctx, r * 1.08, 6, Math.PI / 6)
    ctx.fillStyle = gradient(ctx, -r, -r, r, r, [light, face, dark])
    ctx.fill()
  } else {
    circle(ctx, 0, r * 0.1, r)
    ctx.fillStyle = shade(dark, -0.35)
    ctx.fill()
    circle(ctx, 0, 0, r)
    ctx.fillStyle = gradient(ctx, -r, -r, r, r, [light, face, dark])
    ctx.fill()
  }
  const dome = ctx.createRadialGradient(-r * 0.3, -r * 0.38, r * 0.08, 0, 0, r * 0.86)
  dome.addColorStop(0, light)
  dome.addColorStop(0.45, face)
  dome.addColorStop(1, shade(face, -0.24))
  circle(ctx, 0, 0, r * 0.82)
  ctx.fillStyle = dome
  ctx.fill()
  ctx.lineCap = 'round'
  ctx.lineWidth = r * 0.12
  ctx.strokeStyle = 'rgba(255,255,255,.8)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.74, Math.PI * 1.08, Math.PI * 1.5)
  ctx.stroke()
  ctx.lineWidth = r * 0.07
  ctx.strokeStyle = 'rgba(255,255,255,.28)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.74, 0.1, 1.3)
  ctx.stroke()
  ctx.restore()
}

export function drawCap(ctx: Ctx, r: number): void {
  circle(ctx, 0, r * 0.12, r * 1.06)
  ctx.fillStyle = '#17181c'
  ctx.fill()
  circle(ctx, 0, 0, r * 1.06)
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.06)
  g.addColorStop(0, '#8a909c')
  g.addColorStop(0.5, '#4a4e58')
  g.addColorStop(1, '#2c2f37')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = `800 ${r * 1.35}px "Rubik Variable", system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('?', 0, r * 0.08)
}

export function drawRust(ctx: Ctx, r: number): void {
  const blobs = [[-0.72, 0.42, 0.42], [-0.35, 0.78, 0.36], [0.2, 0.86, 0.3], [0.68, 0.5, 0.36], [0.86, 0.02, 0.24], [-0.88, -0.08, 0.26], [0.6, -0.66, 0.26], [0.95, -0.32, 0.16]]
  for (const [i, [x, y, s]] of blobs.entries()) {
    circle(ctx, x * r, y * r, s * r)
    ctx.fillStyle = i % 2 ? 'rgba(139,69,24,.94)' : 'rgba(176,91,34,.94)'
    ctx.fill()
    circle(ctx, x * r - s * r * 0.25, y * r - s * r * 0.3, s * r * 0.38)
    ctx.fillStyle = 'rgba(232,146,72,.8)'
    ctx.fill()
  }
}

/** Collar with a pole marking. Both halves of a pair share a collar colour, so partners can be matched up. */
export function drawMagnet(ctx: Ctx, r: number, north: boolean, collar = '#eef2f6'): void {
  ctx.lineWidth = r * 0.34
  for (const [from, to, colour] of [[0, Math.PI, north ? '#e5342f' : '#2272ee'], [Math.PI, TAU, collar]] as const) {
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.08, from, to)
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  ctx.lineWidth = r * 0.07
  ctx.strokeStyle = 'rgba(20,24,32,.7)'
  for (const k of [0.9, 1.26]) {
    circle(ctx, 0, 0, r * k)
    ctx.stroke()
  }
}

export function drawLock(ctx: Ctx, r: number): void {
  ctx.lineWidth = r * 0.3
  ctx.strokeStyle = '#59616c'
  ctx.beginPath()
  ctx.arc(0, -r * 0.2, r * 0.46, Math.PI, 0)
  ctx.lineTo(r * 0.46, r * 0.15)
  ctx.moveTo(-r * 0.46, -r * 0.2)
  ctx.lineTo(-r * 0.46, r * 0.15)
  ctx.stroke()
  ctx.beginPath()
  ctx.roundRect(-r * 0.8, 0, r * 1.6, r * 1.1, r * 0.22)
  ctx.fillStyle = gradient(ctx, 0, 0, 0, r * 1.1, ['#ffe07a', '#f0ab12', '#b87400'])
  ctx.fill()
  ctx.lineWidth = r * 0.09
  ctx.strokeStyle = '#6e4300'
  ctx.stroke()
  circle(ctx, 0, r * 0.45, r * 0.18)
  ctx.rect(-r * 0.07, r * 0.45, r * 0.14, r * 0.38)
  ctx.fillStyle = '#4a2c00'
  ctx.fill()
}

export function drawKey(ctx: Ctx, r: number): void {
  ctx.save()
  ctx.rotate(Math.PI / 4)
  for (const [colour, extra] of [['#6e4300', r * 0.16], ['#ffcf3d', 0]] as const) {
    ctx.strokeStyle = colour
    ctx.lineCap = 'round'
    ctx.lineWidth = r * 0.28 + extra
    circle(ctx, -r * 0.5, 0, r * 0.36)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-r * 0.1, 0)
    ctx.lineTo(r, 0)
    ctx.moveTo(r * 0.95, 0)
    ctx.lineTo(r * 0.95, r * 0.34)
    ctx.moveTo(r * 0.55, 0)
    ctx.lineTo(r * 0.55, r * 0.28)
    ctx.stroke()
  }
  ctx.restore()
}

/** The threaded shaft seen as a screw backs out, drawn downwards from the origin. */
export function drawShaft(ctx: Ctx, r: number, length: number): void {
  const w = r * 0.42
  ctx.beginPath()
  ctx.moveTo(-w, 0)
  ctx.lineTo(w, 0)
  ctx.lineTo(w * 0.8, length * 0.82)
  ctx.lineTo(0, length)
  ctx.lineTo(-w * 0.8, length * 0.82)
  ctx.closePath()
  ctx.fillStyle = gradient(ctx, -w, 0, w, 0, ['#6d757f', '#f0f4f8', '#9aa4af', '#555d67'])
  ctx.fill()
  ctx.lineWidth = r * 0.11
  ctx.strokeStyle = 'rgba(40,46,56,.75)'
  for (let y = length * 0.12; y < length * 0.85; y += r * 0.27) {
    ctx.beginPath()
    ctx.moveTo(-w * 1.15, y + r * 0.1)
    ctx.lineTo(w * 1.15, y - r * 0.06)
    ctx.stroke()
  }
}

export function drawHole(ctx: Ctx, r: number): void {
  circle(ctx, 0, r * 0.07, r * 0.62)
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  ctx.fill()
  circle(ctx, 0, 0, r * 0.6)
  ctx.fillStyle = gradient(ctx, 0, -r * 0.6, 0, r * 0.6, ['#0d0805', '#3a2a20'])
  ctx.fill()
}

/** A complete screw, for menus. */
export function drawScrew(ctx: Ctx, colour: Colour, r: number, kind: ScrewKind = 'standard'): void {
  if (kind === 'magnetic') drawMagnet(ctx, r, true)
  drawHead(ctx, colour, r, kind === 'bolt')
  drawDrive(ctx, colour, r)
  if (kind === 'rusted') drawRust(ctx, r)
  if (kind === 'hidden') drawCap(ctx, r)
  if (kind === 'locked') drawLock(ctx, r)
}
