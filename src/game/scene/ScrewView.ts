import Phaser from 'phaser'
import type { Screw } from '../logic/rules'

export const SHEET = 'sheet'

/** One screw, which can sit in a panel, back out of its hole, fly, and rest in a box or tray. */
export class ScrewView extends Phaser.GameObjects.Container {
  private readonly blob: Phaser.GameObjects.Image
  private readonly shaft: Phaser.GameObjects.Image
  /** Everything that rises out of the hole. */
  private readonly head: Phaser.GameObjects.Container
  private readonly drive: Phaser.GameObjects.Image
  private cap: Phaser.GameObjects.Image | null = null
  private lock: Phaser.GameObjects.Image | null = null
  private key: Phaser.GameObjects.Image | null = null
  /** Settles once the screw has landed wherever it was last sent. */
  ready: Promise<void> = Promise.resolve()

  constructor(scene: Phaser.Scene, readonly screw: Screw, readonly radius: number, look: { capped: boolean; locked: boolean; hasKey: boolean; pair: number }) {
    super(scene, 0, 0)
    const image = (name: string): Phaser.GameObjects.Image => scene.make.image({ key: SHEET, frame: name }, false)
    this.blob = image('blob').setPosition(0, radius * 0.3).setAlpha(0.75)
    this.shaft = image('shaft').setOrigin(0.5, 0).setScale(1, 0).setVisible(false)
    this.drive = image(`drive-${screw.colour}`).setAngle((screw.id * 47) % 90)
    const parts = [image(`${screw.kind === 'bolt' ? 'bolt' : 'head'}-${screw.colour}`), this.drive]
    if (screw.kind === 'magnetic') parts.unshift(image(`magnet-${screw.id < screw.pair ? 'n' : 's'}${look.pair}`))
    if (screw.kind === 'rusted') parts.push(image('rust'))
    this.head = scene.make.container({}, false).add(parts)
    if (look.capped) this.head.add((this.cap = image('cap')))
    if (look.locked) this.head.add((this.lock = image('lock')))
    if (look.hasKey) this.head.add((this.key = image('key').setPosition(radius * 0.75, -radius * 0.75)))
    this.add([this.blob, this.shaft, this.head])
  }

  /** Spins the head and raises it, showing the shaft underneath. */
  unscrew(duration: number): void {
    const rise = this.radius * 2
    this.shaft.setVisible(true).setPosition(0, 0)
    this.scene.tweens.add({ targets: this.drive, angle: this.drive.angle - 540, duration, ease: 'Sine.easeIn' })
    this.scene.tweens.add({ targets: [this.head, this.shaft], y: -rise, duration, ease: 'Sine.easeIn' })
    this.scene.tweens.add({ targets: this.shaft, scaleY: 1, duration, ease: 'Sine.easeIn' })
    this.scene.tweens.add({ targets: this.blob, y: this.radius * 1.1, alpha: 0.4, duration })
  }

  /** Drops the raised head back down flat. */
  seat(duration: number): void {
    this.scene.tweens.add({ targets: [this.head, this.shaft], y: 0, duration, ease: 'Quad.easeIn' })
    this.scene.tweens.add({ targets: this.shaft, scaleY: 0, duration, ease: 'Quad.easeIn', onComplete: () => this.shaft.setVisible(false) })
    this.scene.tweens.add({ targets: this.blob, y: this.radius * 0.2, alpha: 0.4, duration })
  }

  /** Seats the screw towards the end of its flight. */
  seatSoon(delay: number, duration: number): void {
    this.scene.time.delayedCall(delay, () => this.active && this.seat(duration))
  }

  popCap(): void {
    const { cap } = this
    if (!cap) return
    this.cap = null
    this.scene.tweens.add({ targets: cap, x: this.radius * 4, angle: 300, duration: 480, ease: 'Linear' })
    this.scene.tweens.add({ targets: cap, y: { from: 0, to: -this.radius * 5 }, duration: 240, ease: 'Quad.easeOut', yoyo: true, onComplete: () => cap.destroy() })
    this.scene.tweens.add({ targets: cap, alpha: 0, delay: 300, duration: 180 })
    this.scene.tweens.add({ targets: this.head, scale: { from: 1.3, to: 1 }, duration: 260, ease: 'Back.easeOut' })
  }

  /** Hands over the key image so that it can fly to its lock. */
  takeKey(): Phaser.GameObjects.Image | null {
    const { key } = this
    this.key = null
    if (key) this.head.remove(key)
    return key
  }

  openLock(): void {
    const { lock } = this
    if (!lock) return
    this.lock = null
    this.scene.tweens.add({ targets: lock, scale: 1.7, angle: 40, alpha: 0, y: -this.radius * 1.5, duration: 340, ease: 'Quad.easeOut', onComplete: () => lock.destroy() })
  }

  shake(): void {
    this.scene.tweens.killTweensOf(this.head)
    this.head.setPosition(0, 0).setScale(1)
    this.scene.tweens.add({ targets: this.head, x: { from: -this.radius * 0.22, to: this.radius * 0.22 }, duration: 45, yoyo: true, repeat: 3, onComplete: () => this.head.setX(0) })
  }
}
