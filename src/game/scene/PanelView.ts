import Phaser from 'phaser'
import { drawPanel, drawPanelShadow, extentOf, SHADOW_BLUR } from '../art/panelArt'
import type { Look } from '../config/worlds'
import type { PanelData } from '../logic/types'
import { paint } from './sheet'

/** Shadows are blurred anyway, so they are kept at a fraction of the size. */
const SHADOW_SCALE = 0.3

/** A panel with its shadow, holes and screws. Its origin is the panel's centre. */
export class PanelView extends Phaser.GameObjects.Container {
  private readonly shadow: Phaser.GameObjects.Image
  private readonly face: Phaser.GameObjects.Image
  private swing: Phaser.Tweens.Tween | null = null
  home = { x: 0, y: 0 }

  constructor(scene: Phaser.Scene, readonly panel: PanelData, readonly index: number, u: number, look: Look, prefix: string) {
    super(scene, 0, 0)
    const at = extentOf(panel, 1)
    const face = `${prefix}-face-${index}`
    paint(scene.textures, face, at.w * u, at.h * u, (ctx) => {
      ctx.translate(-at.left * u, -at.top * u)
      drawPanel(ctx, panel, u, look, index + 1)
    })
    const wide = extentOf(panel, SHADOW_BLUR * 1.6)
    const dark = `${prefix}-shadow-${index}`
    const su = u * SHADOW_SCALE
    paint(scene.textures, dark, wide.w * su, wide.h * su, (ctx) => {
      ctx.translate(-wide.left * su, -wide.top * su)
      drawPanelShadow(ctx, panel, su)
    })
    this.shadow = scene.make.image({ key: dark }, false).setOrigin(0).setScale(1 / SHADOW_SCALE).setPosition((wide.left + 0.7) * u, (wide.top + 1.3) * u)
    this.face = scene.make.image({ key: face }, false).setOrigin(0).setPosition(at.left * u, at.top * u)
    this.add([this.shadow, this.face])
  }

  flash(): void {
    this.face.setTint(0xff9c8a)
    this.scene.time.delayedCall(190, () => this.face.clearTint())
  }

  highlight(on: boolean): void {
    if (on) this.face.setTint(0xffe9a0)
    else this.face.clearTint()
  }

  liftShadow(): void {
    this.scene.tweens.add({ targets: this.shadow, alpha: 0, x: this.shadow.x + this.panel.w * 0.2, y: this.shadow.y + this.panel.w * 0.4, duration: 260 })
  }

  /** Hanging from one last screw, the panel sways around it and settles. */
  sway(px: number, py: number, strength: number): void {
    this.swing?.remove()
    this.swing = this.scene.tweens.addCounter({
      from: 0, to: 1, duration: 1500,
      onUpdate: (t) => {
        const k = t.getValue() ?? 1
        this.tilt(px, py, strength * Math.sin(k * Math.PI * 7) * (1 - k) ** 2)
      },
      onComplete: () => this.tilt(px, py, 0),
    })
  }

  stopSway(): void {
    this.swing?.remove()
    this.swing = null
  }

  /** Rotates around a point given relative to the panel's centre. */
  private tilt(px: number, py: number, angle: number): void {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    this.setRotation(angle).setPosition(this.home.x + px - (px * c - py * s), this.home.y + py - (px * s + py * c))
  }
}
