import Phaser from 'phaser'
import { roundRect } from '../art/canvas'
import { drawBlob, drawBoard, drawMiniBox, drawWall } from '../art/boardArt'
import { drawCap, drawDrive, drawHead, drawHole, drawKey, drawLock, drawMagnet, drawRust, drawShaft } from '../art/screwArt'
import type { Look } from '../config/worlds'
import { BOARD, contains, edgeDistance, SCREW_RADIUS } from '../logic/geometry'
import { isOut, isStanding, panelAt, screwAt, whyStuck, type GameEvent, type Refusal } from '../logic/rules'
import type { GameSession } from '../logic/session'
import { COLOURS, type Colour } from '../logic/types'
import { Effects } from './effects'
import { PanelView } from './PanelView'
import { Rack } from './Rack'
import { ScrewView, SHEET } from './ScrewView'
import { buildSheet, paint, type Sprite } from './sheet'

export type SceneCue = 'unscrew' | 'land' | 'spare' | 'shut' | 'open' | 'wood' | 'metal' | 'glass' | 'heavy' | 'refuse' | 'cap' | 'unlock' | 'rust' | 'magnet' | 'slide'

export interface SceneConfig {
  session: GameSession
  look: Look
  insets: () => { top: number; bottom: number }
  calm: boolean
  dpr: number
  onTap: (screw: number) => void
  onPickPanel: (panel: number) => void
  onCue: (cue: SceneCue) => void
  onReady: () => void
}

interface Faller { view: PanelView; vx: number; vy: number; spin: number }

const UNSCREW = 230
const FLIGHT = 340
const TAP_REACH = 8
const PAIR_COLLARS = ['#f2f5f8', '#2b2f38']

export class ScrewScene extends Phaser.Scene {
  private config!: SceneConfig
  private u = 1
  private origin = { x: 0, y: 0 }
  private panels: PanelView[] = []
  private screws: ScrewView[] = []
  private rack!: Rack
  private effects!: Effects
  private fallers: Faller[] = []
  private hintRing: Phaser.GameObjects.Image | null = null
  /** Per box slot, the animations still to play there, in order. */
  private lanes: Promise<void>[] = []
  /** Colour of the box on show in each slot, which can trail behind the rules. */
  private colours: Colour[] = []
  private pending: Promise<unknown>[] = []
  private picking = false
  /** Every build gets fresh texture names and makes older animations stand down. */
  private build = 0

  constructor() {
    super('screws')
  }

  init(config: SceneConfig): void {
    this.config = config
  }

  create(): void {
    this.picking = false
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p))
    this.rebuild({ entrance: true })
    this.config.onReady()
  }

  /** Lays the board out again from the session. After undo the existing textures still fit. */
  rebuild({ entrance = false, redraw = true } = {}): void {
    const { session, look, insets, calm, dpr } = this.config
    const { level, state } = session
    this.build++
    this.tweens.killAll()
    this.time.removeAllEvents()
    this.children.removeAll(true)
    if (redraw) for (const key of this.textures.getTextureKeys()) this.textures.remove(key)
    this.fallers = []
    this.pending = []
    this.hintRing = null
    this.lanes = level.data.boxes.slice(0, level.data.open).map(() => Promise.resolve())

    const { width, height } = this.scale
    const inset = insets()
    const margin = 10 * dpr
    const rackW = Math.min(width - margin * 2, 440 * dpr)
    const rackTop = inset.top * dpr
    const boardTop = rackTop + 118 * dpr
    const boardRoom = height - inset.bottom * dpr - boardTop
    this.u = Math.min((width - margin) / (BOARD.w + 6), boardRoom / (BOARD.h + 7), 5.6 * dpr)
    const { u } = this
    this.origin = { x: width / 2, y: boardTop + boardRoom / 2 }

    const r = SCREW_RADIUS * u
    this.sprites(r, dpr)
    this.add.image(0, 0, paint(this.textures, 'wall', width / 2, height / 2, (ctx) => drawWall(ctx, width / 2, height / 2, look))).setOrigin(0).setScale(2)
    const bw = (BOARD.w + 6) * u
    const bh = (BOARD.h + 7) * u
    this.add.image(this.origin.x, this.origin.y, paint(this.textures, 'board', bw, bh, (ctx) => drawBoard(ctx, bw, bh, u, look)))
    this.effects = new Effects(this, u, calm)

    this.rack = new Rack(this, level, { left: (width - rackW) / 2, top: rackTop, width: rackW, px: dpr }, r)
    this.rack.setTray(session.tray)
    this.rack.showNext(state.queue)
    state.open.forEach((b, slot) => {
      if (!b) return
      this.colours[slot] = b.colour
      this.rack.place(slot, b)
      this.rack.prefill(slot, b)
    })

    this.panels = level.data.panels.map((panel, i) => {
      const view = new PanelView(this, panel, i, u, look, 'panel')
      const at = panelAt(panel, state.phase)
      view.home = this.toScreen(at)
      view.setPosition(view.home.x, view.home.y).setDepth(10 + i * 10)
      this.add.existing(view)
      if (!isStanding(state, i)) view.setVisible(false)
      return view
    })
    const pairs = level.screws.filter((s) => s.pair > s.id).map((s) => s.id)
    this.screws = level.screws.map((s) => {
      const out = isOut(state, s.id)
      const view = new ScrewView(this, s, r, { capped: !out && session.isCapped(s.id), locked: s.key >= 0 && !isOut(state, s.key), hasKey: level.screws.some((o) => o.key === s.id), pair: Math.max(0, pairs.indexOf(Math.min(s.id, s.pair))) % PAIR_COLLARS.length })
      const panel = this.panels[s.panel]
      panel.add(this.make.image({ key: SHEET, frame: 'hole' }, false).setPosition(s.x * u, s.y * u))
      if (out) {
        view.setVisible(false)
        if (state.tray.includes(s.id)) {
          const at = this.rack.trayAt(state.tray, s.id)
          this.add.existing(view.setVisible(true).setPosition(at.x, at.y).setScale(this.rack.trayScale).setDepth(520))
        }
      } else panel.add(view.setPosition(s.x * u, s.y * u))
      return view
    })
    this.rack.warn(state)

    if (entrance && !calm) for (const p of this.panels) {
      p.setAlpha(0).setY(p.home.y - 26 * u).setScale(1.08)
      this.tweens.add({ targets: p, y: p.home.y, alpha: 1, scale: 1, delay: 70 + p.index * 45, duration: 300, ease: 'Bounce.easeOut' })
    }
  }

  private sprites(r: number, dpr: number): void {
    const list: Sprite[] = COLOURS.flatMap((c) => [
      { name: `head-${c}`, w: r * 2.5, h: r * 2.5, draw: (ctx) => drawHead(ctx, c, r, false) },
      { name: `bolt-${c}`, w: r * 2.8, h: r * 2.8, draw: (ctx) => drawHead(ctx, c, r, true) },
      { name: `drive-${c}`, w: r * 1.6, h: r * 1.6, draw: (ctx) => drawDrive(ctx, c, r) },
      { name: `mini-${c}`, w: 25 * dpr, h: 25 * dpr, corner: true, draw: (ctx) => drawMiniBox(ctx, c, 24 * dpr) },
    ])
    list.push(
      { name: 'cap', w: r * 2.5, h: r * 2.5, draw: (ctx) => drawCap(ctx, r) },
      { name: 'rust', w: r * 2.7, h: r * 2.7, draw: (ctx) => drawRust(ctx, r) },
      ...PAIR_COLLARS.flatMap((collar, i): Sprite[] => [
        { name: `magnet-n${i}`, w: r * 2.8, h: r * 2.8, draw: (ctx) => drawMagnet(ctx, r, true, collar) },
        { name: `magnet-s${i}`, w: r * 2.8, h: r * 2.8, draw: (ctx) => drawMagnet(ctx, r, false, collar) },
      ]),
      { name: 'lock', w: r * 2, h: r * 2.6, draw: (ctx) => drawLock(ctx, r) },
      { name: 'key', w: r * 3, h: r * 3, draw: (ctx) => drawKey(ctx, r * 0.95) },
      { name: 'shaft', w: r * 1.2, h: r * 2.4, corner: true, draw: (ctx) => {
        ctx.translate(r * 0.6, 0)
        drawShaft(ctx, r, r * 2.3)
      } },
      { name: 'hole', w: r * 1.6, h: r * 1.6, draw: (ctx) => drawHole(ctx, r) },
      { name: 'blob', w: r * 4, h: r * 4, corner: true, draw: (ctx) => drawBlob(ctx, r * 4) },
      { name: 'puff', w: r * 2, h: r * 2, draw: (ctx) => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
        g.addColorStop(0, 'rgba(255,255,255,.9)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(-r, -r, r * 2, r * 2)
      } },
      { name: 'spark', w: r, h: r, draw: (ctx) => {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const k = i % 2 ? r * 0.13 : r * 0.48
          ctx.lineTo(Math.cos((i / 8) * Math.PI * 2) * k, Math.sin((i / 8) * Math.PI * 2) * k)
        }
        ctx.fill()
      } },
      { name: 'shard', w: r * 1.6, h: r * 1.6, draw: (ctx) => {
        ctx.beginPath()
        ctx.moveTo(-r * 0.6, r * 0.5)
        ctx.lineTo(r * 0.1, -r * 0.7)
        ctx.lineTo(r * 0.65, r * 0.3)
        ctx.closePath()
        ctx.fillStyle = 'rgba(200,242,255,.75)'
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = r * 0.08
        ctx.stroke()
      } },
      { name: 'confetti', w: r, h: r * 0.6, draw: (ctx) => {
        ctx.fillStyle = '#fff'
        roundRect(ctx, -r * 0.45, -r * 0.25, r * 0.9, r * 0.5, r * 0.1)
        ctx.fill()
      } },
      { name: 'ring', w: r * 4, h: r * 4, draw: (ctx) => {
        for (const [w, colour] of [[r * 0.6, 'rgba(255,214,64,.4)'], [r * 0.28, '#fff3b0']] as const) {
          ctx.beginPath()
          ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2)
          ctx.lineWidth = w
          ctx.strokeStyle = colour
          ctx.stroke()
        }
      } },
    )
    buildSheet(this.textures, SHEET, list)
  }

  private toScreen(p: { x: number; y: number }): { x: number; y: number } {
    return { x: this.origin.x + p.x * this.u, y: this.origin.y - 0.8 * this.u + p.y * this.u }
  }

  // ---- Input ----

  private tap(p: Phaser.Input.Pointer): void {
    const { session } = this.config
    const { level, state } = session
    const x = (p.x - this.origin.x) / this.u
    const y = (p.y - this.origin.y) / this.u + 0.8
    const inPanel = (i: number, px: number, py: number): boolean => {
      const at = panelAt(level.data.panels[i], state.phase)
      return contains(level.contours[i], px - at.x, py - at.y)
    }
    if (this.picking) {
      for (let i = level.data.panels.length - 1; i >= 0; i--) if (isStanding(state, i) && inPanel(i, x, y)) return this.config.onPickPanel(i)
      return
    }
    let best = -1
    let bestScore = Infinity
    for (const s of level.screws) {
      if (isOut(state, s.id)) continue
      const at = screwAt(level, s.id, state.phase)
      const d = Math.hypot(at.x - x, at.y - y)
      if (d > TAP_REACH) continue
      const blocked = whyStuck(level, state, s.id) === 'blocked'
      // Covered screws only count when part of them can be seen and the tap is right on them.
      if (blocked && (d > SCREW_RADIUS * 1.1 || !this.peeks(s.id, at))) continue
      const score = d + (blocked ? 4 : 0)
      if (score < bestScore) {
        best = s.id
        bestScore = score
      }
    }
    if (best >= 0) this.config.onTap(best)
  }

  private peeks(id: number, at: { x: number; y: number }): boolean {
    const { level, state } = this.config.session
    return level.data.panels.every((panel, j) => {
      if (panel.kind === 'glass' || !((level.cover[state.phase][id] & state.panels) >> j & 1)) return true
      const top = panelAt(panel, state.phase)
      return edgeDistance(level.contours[j], at.x - top.x, at.y - top.y) > -SCREW_RADIUS
    })
  }

  setPicking(on: boolean): void {
    this.picking = on
    this.panels.forEach((p) => p.highlight(on))
  }

  refuse(id: number, why: Refusal): void {
    const { level, state } = this.config.session
    this.config.onCue('refuse')
    this.screws[id].shake()
    const s = level.screws[id]
    const mask = why === 'blocked' ? level.cover[state.phase][id] : why === 'heavy' ? level.load[state.phase][s.panel] : 0
    this.panels.forEach((p, i) => (mask & state.panels) >> i & 1 && p.flash())
    if (why === 'full') this.rack.refuse()
    if (why === 'partner') this.screws[s.pair].shake()
    if (why === 'locked') this.screws[s.key].shake()
  }

  popCap(id: number): void {
    this.config.onCue('cap')
    this.screws[id].popCap()
  }

  showHint(id: number): void {
    this.clearHint()
    const view = this.screws[id]
    this.hintRing = this.make.image({ key: SHEET, frame: 'ring' }, false)
    view.add(this.hintRing)
    this.tweens.add({ targets: this.hintRing, scale: { from: 0.85, to: 1.2 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  private clearHint(): void {
    if (!this.hintRing) return
    this.tweens.killTweensOf(this.hintRing)
    this.hintRing.destroy()
    this.hintRing = null
  }

  // ---- Playback ----

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve))
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => this.tweens.add({ ...config, onComplete: () => resolve() }))
  }

  private cue(name: SceneCue, build: number): void {
    if (build === this.build) this.config.onCue(name)
  }

  addTraySpace(): void {
    const { session } = this.config
    this.rack.setTray(session.tray)
    this.rack.warn(session.state)
    this.tidyTray(180)
    const at = this.rack.nextPoint()
    this.effects.sparkle(at.x - 60 * this.config.dpr, at.y, 14)
  }

  /** Animates what just happened. The rules have already moved on, so taps never have to wait. */
  play(events: GameEvent[]): void {
    this.clearHint()
    const { session } = this.config
    const { level } = session
    const { build } = this
    let order = 0
    for (const e of events) {
      if (e.type === 'out') {
        const s = level.screws[e.screw]
        const view = this.screws[e.screw]
        const delay = order++ * 70
        const cap = level.data.boxes[0].cap
        const to = e.to === 'box' ? this.rack.slotAt(e.slot, e.index, cap) : e.to === 'tray' ? this.rack.trayAt([...session.state.tray, ...(session.state.tray.includes(e.screw) ? [] : [e.screw])], e.screw) : this.rack.nextPoint()
        const flight = this.fly(view, to, e.to === 'box' ? this.rack.boxScale : this.rack.trayScale, delay)
        if (s.kind === 'rusted') this.time.delayedCall(delay, () => {
          const at = this.toScreen(screwAt(level, s.id, session.state.phase))
          this.effects.rust(at.x, at.y)
          this.cue('rust', build)
        })
        if (s.pair >= 0 && order === 1) this.cue('magnet', build)
        if (e.to === 'box') {
          const { slot } = e
          this.lanes[slot] = this.lanes[slot].then(() => flight).then(() => this.land(view, slot, build))
          view.ready = this.lanes[slot]
        } else {
          view.ready = flight.then(() => {
            if (build !== this.build) return
            this.cue('spare', build)
            if (e.to === 'queue') {
              this.effects.sparkle(view.x, view.y, 6)
              view.setVisible(false)
            } else this.tidyTray(120)
          })
        }
        this.pending.push(view.ready)
        const panel = this.panels[s.panel]
        const left = level.held[s.panel].filter((o) => !isOut(session.state, o))
        if (left.length === 1 && !this.config.calm) {
          const last = level.screws[left[0]]
          panel.sway(last.x * this.u, last.y * this.u, Phaser.Math.Clamp((last.x - s.x) / 500 || 0.04, -0.07, 0.07))
        }
      } else if (e.type === 'ship') {
        const { slot } = e
        this.lanes[slot] = this.lanes[slot].then(() => this.ship(slot, build))
        this.pending.push(this.lanes[slot])
      } else if (e.type === 'arrive') {
        const { slot, box } = e
        this.lanes[slot] = this.lanes[slot].then(() => {
          if (build !== this.build) return
          this.cue('open', build)
          this.colours[slot] = box.colour
          return this.rack.arrive(slot, box)
        })
      } else if (e.type === 'transfer') {
        const { slot, index, screw } = e
        const view = this.screws[screw]
        const landed = view.ready
        this.lanes[slot] = this.lanes[slot].then(() => landed).then(async () => {
          if (build !== this.build) return
          const to = this.rack.slotAt(slot, index, level.data.boxes[0].cap)
          view.setDepth(9000)
          await this.tween({ targets: view, x: to.x, y: to.y, scale: this.rack.boxScale, duration: 200, ease: 'Sine.easeInOut' })
          this.land(view, slot, build)
          this.tidyTray(140)
        })
        view.ready = this.lanes[slot]
        this.pending.push(this.lanes[slot])
      } else if (e.type === 'fall') this.pending.push(this.wait(UNSCREW + (order - 1) * 70).then(() => this.fall(e.panel, e.last, build)))
      else if (e.type === 'unlock') this.pending.push(this.unlock(e.key, e.screw, build))
      else this.slide(e.phase, build)
    }
    this.rack.showNext(session.state.queue)
    this.rack.warn(session.state)
  }

  private async fly(view: ScrewView, to: { x: number; y: number }, scale: number, delay: number): Promise<void> {
    const { build } = this
    // Swap from the panel's space to the board's, so the screw flies above everything.
    const m = view.parentContainer as PanelView | null
    if (m) {
      m.remove(view)
      const { screw } = view
      view.setPosition(m.home.x + screw.x * this.u, m.home.y + screw.y * this.u)
      this.add.existing(view)
    }
    view.setDepth(9000 + view.screw.id)
    if (delay) await this.wait(delay)
    if (build !== this.build) return
    this.cue('unscrew', build)
    view.unscrew(UNSCREW)
    await this.wait(UNSCREW)
    if (build !== this.build) return
    const from = { x: view.x, y: view.y }
    const mid = { x: (from.x + to.x) / 2 + (from.x < to.x ? -1 : 1) * 14 * this.u, y: Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.25 }
    const lean = Phaser.Math.Clamp((to.x - from.x) * 0.06, -16, 16)
    view.seatSoon(FLIGHT * 0.62, FLIGHT * 0.38)
    this.tweens.add({ targets: view, angle: { from: lean, to: 0 }, duration: FLIGHT, ease: 'Quad.easeIn' })
    this.tweens.add({ targets: view, scale: scale * 1.35, duration: FLIGHT * 0.5, ease: 'Sine.easeOut' })
    this.time.delayedCall(FLIGHT * 0.5, () => this.tweens.add({ targets: view, scale, duration: FLIGHT * 0.5, ease: 'Sine.easeIn' }))
    await new Promise<void>((resolve) => this.tweens.addCounter({
      from: 0, to: 1, duration: FLIGHT, ease: 'Sine.easeInOut',
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 1
        const k = 1 - t
        view.setPosition(k * k * from.x + 2 * k * t * mid.x + t * t * to.x, k * k * from.y + 2 * k * t * mid.y + t * t * to.y)
      },
      onComplete: () => resolve(),
    }))
  }

  private land(view: ScrewView, slot: number, build: number): void {
    if (build !== this.build) return
    this.effects.sparkle(view.x, view.y, 5)
    this.rack.adopt(slot, view)
    this.cue('land', build)
  }

  private async ship(slot: number, build: number): Promise<void> {
    if (build !== this.build) return
    const at = this.rack.slotAt(slot, 1, 3)
    await this.rack.ship(slot, this.colours[slot], () => {
      this.cue('shut', build)
      this.effects.sparkle(at.x, at.y, 12)
    })
  }

  private tidyTray(duration: number): void {
    const { tray } = this.config.session.state
    for (const id of tray) {
      const view = this.screws[id]
      if (view.depth >= 9000 && this.tweens.isTweening(view)) continue
      const at = this.rack.trayAt(tray, id)
      view.setDepth(520)
      this.tweens.add({ targets: view, x: at.x, y: at.y, duration, ease: 'Sine.easeOut' })
    }
  }

  private async unlock(key: number, lock: number, build: number): Promise<void> {
    const icon = this.screws[key].takeKey()
    const from = this.panels[this.screws[key].screw.panel]
    const target = this.screws[lock]
    if (icon) {
      const s = this.screws[key].screw
      this.add.existing(icon.setPosition(from.home.x + s.x * this.u, from.home.y + s.y * this.u).setDepth(9400).setScale(1.5))
      const to = this.toScreen(screwAt(this.config.session.level, lock, this.config.session.state.phase))
      await this.tween({ targets: icon, x: to.x, y: to.y, angle: 360, scale: 1, delay: 160, duration: 420, ease: 'Sine.easeInOut' })
      icon.destroy()
      if (build !== this.build) return
      this.effects.sparkle(to.x, to.y, 12)
    }
    target.openLock()
    this.cue('unlock', build)
  }

  private slide(phase: 0 | 1, build: number): void {
    const { level, state } = this.config.session
    this.panels.forEach((view, i) => {
      if (!view.panel.move || !isStanding(state, i)) return
      view.stopSway()
      view.setRotation(0)
      view.home = this.toScreen(panelAt(level.data.panels[i], phase))
      this.tweens.killTweensOf(view)
      this.tweens.add({ targets: view, x: view.home.x, y: view.home.y, delay: 120, duration: 300, ease: 'Sine.easeInOut', onStart: () => this.cue('slide', build) })
    })
  }

  private async fall(index: number, last: number, build: number): Promise<void> {
    if (build !== this.build) return
    const view = this.panels[index]
    const { panel } = view
    const { u } = this
    view.stopSway()
    this.tweens.killTweensOf(view)
    view.setAlpha(1).setScale(1)
    this.cue(panel.kind, build)
    if (panel.kind === 'glass') {
      const { contours } = this.config.session.level
      const points: Array<{ x: number; y: number }> = []
      for (let x = -panel.w; x <= panel.w; x += 9) for (let y = -panel.h; y <= panel.h; y += 9) if (contains(contours[index], x, y)) points.push({ x: view.x + x * u, y: view.y + y * u })
      this.effects.shatter(points)
      view.setVisible(false)
      return this.wait(350)
    }
    const s = this.config.session.level.screws[last]
    view.liftShadow()
    this.effects.dust(view.x + s.x * u, view.y + s.y * u, 5)
    // The last screw was holding one side, so the other side drops first.
    const heavy = panel.kind === 'heavy'
    const pull = Phaser.Math.Clamp(-s.x / 22, -1.5, 1.5) || (index % 2 ? 0.35 : -0.35)
    this.fallers.push({ view, vx: -pull * 9 * u, vy: heavy ? 0 : -14 * u, spin: pull * (heavy ? 0.7 : 1.25) })
    if (heavy && !this.config.calm) this.time.delayedCall(420, () => this.cameras.main.shake(180, 0.007))
    await this.wait(450)
  }

  update(_: number, delta: number): void {
    if (!this.fallers.length) return
    const dt = Math.min(delta, 40) / 1000
    const floor = this.scale.height + 80 * this.u
    this.fallers = this.fallers.filter((f) => {
      f.vy += 430 * this.u * dt
      f.view.setPosition(f.view.x + f.vx * dt, f.view.y + f.vy * dt)
      f.view.rotation += f.spin * dt
      f.spin *= 1 + dt * 0.8
      if (f.view.y < floor) return true
      f.view.setVisible(false)
      return false
    })
  }

  /** Resolves once everything played so far has come to rest. */
  async settled(): Promise<void> {
    while (this.pending.length) await Promise.all(this.pending.splice(0))
  }

  async celebrate(): Promise<void> {
    this.effects.celebrate(this.scale.width, this.scale.height)
    await this.wait(this.config.calm ? 300 : 900)
  }
}
