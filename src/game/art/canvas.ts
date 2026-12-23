import type { Contours } from '../logic/geometry'

export type Ctx = CanvasRenderingContext2D

/** Mixes a #rrggbb colour towards white (amount > 0) or black (amount < 0). */
export function shade(css: string, amount: number, alpha = 1): string {
  const n = parseInt(css.slice(1), 16)
  const target = amount > 0 ? 255 : 0
  const k = Math.abs(amount)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (target - c) * k))
  return `rgba(${r},${g},${b},${alpha})`
}

/** Adds the outline to the current path with rounded corners. */
export function trace(ctx: Ctx, contours: Contours, u: number, radius: number, dx = 0, dy = 0): void {
  ctx.beginPath()
  for (const ring of contours) {
    const pts = ring.map((p) => ({ x: p.x * u + dx, y: p.y * u + dy }))
    const n = pts.length
    if (n > 20) pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    else {
      const mid = (i: number) => ({ x: (pts[i % n].x + pts[(i + 1) % n].x) / 2, y: (pts[i % n].y + pts[(i + 1) % n].y) / 2 })
      const start = mid(n - 1)
      ctx.moveTo(start.x, start.y)
      pts.forEach((p, i) => {
        const to = mid(i)
        const from = mid(i + n - 1)
        const room = Math.min(Math.hypot(to.x - p.x, to.y - p.y), Math.hypot(from.x - p.x, from.y - p.y))
        ctx.arcTo(p.x, p.y, to.x, to.y, Math.min(radius, room * 0.95))
        ctx.lineTo(to.x, to.y)
      })
    }
    ctx.closePath()
  }
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function gradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: string[]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  return g
}

/** Canvas filters are missing on older iOS, so blur comes from an offset shadow instead. */
export function softShadow(ctx: Ctx, blur: number, alpha: number, draw: (offset: number) => void): void {
  const far = 5000
  ctx.save()
  ctx.shadowColor = `rgba(20,10,5,${alpha})`
  ctx.shadowBlur = blur
  ctx.shadowOffsetX = far
  ctx.fillStyle = '#000'
  draw(-far)
  ctx.restore()
}
