import type { Look } from '../config/worlds'
import { contoursOf, isRound, type Contours } from '../logic/geometry'
import { seeded, type Random } from '../logic/random'
import type { PanelData } from '../logic/types'
import { gradient, shade, softShadow, trace, type Ctx } from './canvas'

/** How far the side of a panel shows below its face, in board units. */
export const THICKNESS: Record<PanelData['kind'], number> = { wood: 2.4, metal: 1.5, glass: 1.3, heavy: 3.4 }
export const SHADOW_BLUR = 3.4

export interface Extent { left: number; top: number; w: number; h: number }

/** Texture bounds around the panel's centre, in board units. */
export function extentOf(panel: PanelData, margin: number): Extent {
  const pts = contoursOf(panel)[0]
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const left = Math.min(...xs) - margin
  const top = Math.min(...ys) - margin
  return { left, top, w: Math.max(...xs) + margin - left, h: Math.max(...ys) + margin + THICKNESS[panel.kind] - top }
}

const cornerOf = (panel: PanelData): number => (isRound(panel) ? 0 : panel.shape === 'tri' || panel.shape === 'hex' ? 5 : Math.min(4.5, Math.min(panel.w, panel.h) * 0.28))

function woodGrain(ctx: Ctx, panel: PanelData, u: number, tone: string, random: Random): void {
  const reach = (Math.hypot(panel.w, panel.h) / 2) * u
  ctx.rotate((((panel.rot ?? 0) + (panel.h > panel.w ? 90 : 0)) * Math.PI) / 180)
  ctx.fillStyle = gradient(ctx, 0, -reach * 0.6, 0, reach * 0.6, [shade(tone, 0.12), tone, shade(tone, -0.06), shade(tone, 0.06), shade(tone, -0.1)])
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
  const across = (Math.min(panel.w, panel.h) / 2 + 3) * u
  const knots = Array.from({ length: random() < 0.65 ? 1 : 2 }, () => ({ x: (random() - 0.5) * reach * 1.3, y: (random() - 0.5) * across * 1.1, r: (1.2 + random() * 1.6) * u }))
  // Each grain line bends around the knots.
  for (let y = -across; y < across; y += (0.7 + random() * 0.9) * u) {
    const phase = random() * 7
    const amp = (0.2 + random() * 0.5) * u
    ctx.beginPath()
    for (let x = -reach; x <= reach; x += 2.5 * u) {
      let yy = y + Math.sin(x / (15 * u) + phase) * amp
      for (const k of knots) {
        const d = Math.hypot((x - k.x) * 0.45, yy - k.y)
        yy += Math.sign(yy - k.y || 1) * k.r * 1.3 * Math.exp(-((d / (k.r * 2.4)) ** 2))
      }
      ctx.lineTo(x, yy)
    }
    ctx.lineWidth = (0.12 + random() * 0.3) * u
    ctx.strokeStyle = random() < 0.25 ? shade(tone, 0.4, 0.35) : shade(tone, -0.5, 0.14 + random() * 0.24)
    ctx.stroke()
  }
  for (const k of knots) {
    for (let r = 1; r > 0.15; r -= 0.28) {
      ctx.beginPath()
      ctx.ellipse(k.x, k.y, k.r * 1.6 * r, k.r * r, 0, 0, Math.PI * 2)
      ctx.fillStyle = shade(tone, -0.35 - (1 - r) * 0.35, 0.4)
      ctx.fill()
    }
  }
}

function brushedMetal(ctx: Ctx, panel: PanelData, u: number, tone: string, random: Random): void {
  const reach = (Math.hypot(panel.w, panel.h) / 2 + 2) * u
  ctx.fillStyle = gradient(ctx, -reach, -reach, reach, reach, [shade(tone, 0.25), shade(tone, -0.08), shade(tone, 0.42), shade(tone, 0), shade(tone, 0.2), shade(tone, -0.22)])
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
  ctx.rotate((((panel.rot ?? 0) + (panel.h > panel.w ? 90 : 0)) * Math.PI) / 180)
  ctx.lineWidth = Math.max(1, 0.16 * u)
  for (let i = 0; i < 130; i++) {
    const x = (random() * 2 - 1) * reach
    const y = (random() * 2 - 1) * reach
    ctx.strokeStyle = random() < 0.5 ? `rgba(255,255,255,${0.05 + random() * 0.16})` : `rgba(20,30,45,${0.03 + random() * 0.1})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (10 + random() * 40) * u, y)
    ctx.stroke()
  }
}

function castIron(ctx: Ctx, panel: PanelData, contours: Contours, u: number, random: Random): void {
  const reach = (Math.hypot(panel.w, panel.h) / 2 + 2) * u
  ctx.fillStyle = gradient(ctx, 0, -reach, 0, reach, ['#6d7480', '#4b515c', '#3a3f49'])
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.1)'
    const r = (0.2 + random() * 0.6) * u
    ctx.fillRect((random() * 2 - 1) * reach, (random() * 2 - 1) * reach, r, r)
  }
  // Hazard stripes follow the edge.
  const tile = document.createElement('canvas')
  const size = Math.round(6 * u)
  tile.width = tile.height = size
  const t = tile.getContext('2d')!
  t.fillStyle = '#f5b80c'
  t.fillRect(0, 0, size, size)
  t.fillStyle = '#26262b'
  t.beginPath()
  t.moveTo(0, size / 2)
  t.lineTo(size / 2, 0)
  t.lineTo(size, 0)
  t.lineTo(0, size)
  t.moveTo(size, size / 2)
  t.lineTo(size, size)
  t.lineTo(size / 2, size)
  t.fill()
  trace(ctx, contours, u, cornerOf(panel) * u)
  ctx.lineWidth = 3.6 * u
  ctx.strokeStyle = ctx.createPattern(tile, 'repeat')!
  ctx.stroke()
}

function slideArrows(ctx: Ctx, move: [number, number], u: number): void {
  ctx.save()
  ctx.rotate(Math.atan2(move[1], move[0]))
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const [colour, dy] of [['rgba(255,255,255,.5)', 0.35], ['rgba(30,18,10,.62)', 0]] as const) {
    ctx.strokeStyle = colour
    ctx.lineWidth = 1.1 * u
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * 9.5 * u, (-2.2 + dy) * u)
      ctx.lineTo(s * 12 * u, dy * u)
      ctx.lineTo(s * 9.5 * u, (2.2 + dy) * u)
      ctx.stroke()
    }
  }
  ctx.restore()
}

/** Draws a panel around the current origin, lit from the top left. */
export function drawPanel(ctx: Ctx, panel: PanelData, u: number, look: Look, seed: number): void {
  const contours = contoursOf(panel)
  const random = seeded(seed * 977 + 13)
  const r = cornerOf(panel) * u
  const deep = THICKNESS[panel.kind] * u
  const list = panel.kind === 'metal' ? look.metals : look.woods
  const tone = panel.kind === 'heavy' ? '#3a3f49' : panel.kind === 'glass' ? '#8fd3ea' : list[seed % list.length]
  const glass = panel.kind === 'glass'

  // The side of the panel, built up from its face.
  ctx.fillStyle = glass ? 'rgba(70,150,180,.16)' : shade(tone, -0.52)
  for (let d = deep; d > 0; d -= glass ? deep : 1) {
    trace(ctx, contours, u, r, 0, d)
    ctx.fill('evenodd')
  }

  ctx.save()
  trace(ctx, contours, u, r)
  ctx.clip('evenodd')
  ctx.save()
  if (panel.kind === 'wood') woodGrain(ctx, panel, u, tone, random)
  else if (panel.kind === 'metal') brushedMetal(ctx, panel, u, tone, random)
  else if (panel.kind === 'heavy') castIron(ctx, panel, contours, u, random)
  else {
    const reach = (Math.hypot(panel.w, panel.h) / 2) * u
    ctx.fillStyle = gradient(ctx, -reach, -reach, reach, reach, ['rgba(205,243,255,.5)', 'rgba(140,210,235,.26)', 'rgba(190,238,255,.42)'])
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
    ctx.rotate(-Math.PI / 5)
    for (const [y, h] of [[-0.55, 0.16], [-0.32, 0.05], [0.28, 0.1]]) {
      ctx.fillStyle = 'rgba(255,255,255,.3)'
      ctx.fillRect(-reach * 1.5, y * reach, reach * 3, h * reach)
    }
  }
  ctx.restore()

  // Bevel: the same outline, stroked twice and nudged towards and away from the light.
  const b = (glass ? 0.7 : 0.95) * u
  for (const [dx, colour] of [[b * 0.55, `rgba(255,255,255,${glass ? 0.95 : 0.5})`], [-b * 0.55, glass ? 'rgba(40,120,150,.5)' : 'rgba(20,8,0,.34)']] as const) {
    ctx.lineWidth = b * 1.5
    ctx.strokeStyle = colour
    trace(ctx, contours, u, r, dx, dx)
    ctx.stroke()
  }
  if (panel.move) slideArrows(ctx, panel.move, u)
  ctx.restore()

  trace(ctx, contours, u, r)
  ctx.lineWidth = Math.max(1, 0.28 * u)
  ctx.strokeStyle = glass ? 'rgba(235,252,255,.9)' : shade(tone, -0.6, 0.7)
  ctx.stroke()
}

export function drawPanelShadow(ctx: Ctx, panel: PanelData, u: number): void {
  const contours = contoursOf(panel)
  softShadow(ctx, SHADOW_BLUR * u, panel.kind === 'glass' ? 0.28 : 0.62, (offset) => {
    trace(ctx, contours, u, cornerOf(panel) * u, offset, THICKNESS[panel.kind] * u)
    ctx.fill('evenodd')
  })
}
