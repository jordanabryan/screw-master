import Phaser from 'phaser'
import { drawBox, drawLid, drawTray, slotX } from '../art/boardArt'
import type { Box, Level, State } from '../logic/rules'
import { trayUsed } from '../logic/rules'
import { paint } from './sheet'
import { SHEET, type ScrewView } from './ScrewView'

export interface RackArea { left: number; top: number; width: number; px: number }
interface Point { x: number; y: number }

const NEXT_SHOWN = 3

/** The open boxes, the spare tray and a preview of the boxes still to come. */
export class Rack {
  readonly height: number
  private readonly boxes: (Phaser.GameObjects.Container | null)[]
  private trayImage: Phaser.GameObjects.Image | null = null
  private readonly preview: Phaser.GameObjects.Container
  private readonly boxW: number
  private readonly boxH: number
  private readonly trayY: number
  private readonly trayH: number
  private readonly trayR: number
  private readonly slotR: number
  private pitch = 0
  private trayW = 0
  private traySlots = 0
  private readonly nextW: number

  constructor(private readonly scene: Phaser.Scene, private readonly level: Level, private readonly area: RackArea, private readonly screwR: number) {
    const { px, width } = area
    const { open } = level.data
    this.boxes = Array.from({ length: open }, () => null)
    this.boxH = 58 * px
    this.boxW = Math.min(122 * px, (width - (open - 1) * 10 * px) / open)
    this.trayH = 42 * px
    this.trayY = area.top + this.boxH + 9 * px
    this.trayR = 13 * px
    this.slotR = 13 * px
    this.nextW = 88 * px
    this.height = this.boxH + 9 * px + this.trayH
    this.preview = scene.add.container(area.left + width - this.nextW, this.trayY).setDepth(500)
  }

  private boxX(slot: number): number {
    const { open } = this.level.data
    const gap = 10 * this.area.px
    return this.area.left + (this.area.width - open * this.boxW - (open - 1) * gap) / 2 + slot * (this.boxW + gap)
  }

  slotAt(slot: number, index: number, cap: number): Point {
    return { x: this.boxX(slot) + this.boxW * slotX(index, cap), y: this.area.top + (this.boxH * 0.87) / 2 }
  }

  get boxScale(): number { return this.slotR / this.screwR }
  get trayScale(): number { return this.trayR / this.screwR }

  /** Centre of a spare's place; bolts sit across two spaces. */
  trayAt(tray: number[], id: number): Point {
    let used = 0
    for (const other of tray) {
      const { size } = this.level.screws[other]
      if (other === id) return { x: this.area.left + this.pitch * 0.12 + this.pitch * (used + size / 2), y: this.trayY + this.trayH * 0.46 }
      used += size
    }
    return this.nextPoint()
  }

  nextPoint(): Point {
    return { x: this.preview.x + this.nextW * 0.62, y: this.trayY + this.trayH * 0.46 }
  }

  setTray(slots: number): void {
    if (slots === this.traySlots) return
    const room = this.area.width - this.nextW - 8 * this.area.px
    this.traySlots = slots
    this.pitch = Math.min(36 * this.area.px, room / (slots + 0.24))
    this.trayW = this.pitch * (slots + 0.24)
    const key = `tray-${slots}`
    paint(this.scene.textures, key, this.trayW, this.trayH, (ctx) => drawTray(ctx, this.trayW, this.trayH, slots, this.pitch, this.pitch * 0.12, this.trayR))
    this.trayImage?.destroy()
    this.trayImage = this.scene.add.image(this.area.left, this.trayY, key).setOrigin(0).setDepth(500)
  }

  /** Glows red as the tray fills up. */
  warn(state: State): void {
    const left = this.traySlots - trayUsed(this.level, state)
    this.trayImage?.setTint(left <= 0 ? 0xff9a8e : left === 1 ? 0xffd9a0 : 0xffffff)
  }

  refuse(): void {
    if (!this.trayImage) return
    this.scene.tweens.killTweensOf(this.trayImage)
    this.trayImage.setX(this.area.left)
    this.scene.tweens.add({ targets: this.trayImage, x: this.area.left + 5 * this.area.px, duration: 45, yoyo: true, repeat: 3 })
  }

  showNext(queue: Box[]): void {
    this.preview.removeAll(true)
    const { px } = this.area
    const label = this.scene.make.text({ x: 0, y: this.trayH * 0.46, text: queue.length ? 'Next' : 'Last box', style: { fontFamily: '"Rubik Variable", system-ui, sans-serif', fontSize: `${12 * px}px`, fontStyle: '700', color: '#ffffff' } }, false).setOrigin(0, 0.5).setShadow(0, px, 'rgba(0,0,0,.45)', 2 * px)
    this.preview.add(label)
    queue.slice(0, NEXT_SHOWN).forEach((b, i) => {
      const size = [1, 0.8, 0.66][i]
      this.preview.add(this.scene.make.image({ key: SHEET, frame: `mini-${b.colour}` }, false).setScale(size).setAlpha(1 - i * 0.15).setPosition(this.nextW * (0.5 + [0, 0.24, 0.44][i]), this.trayH * 0.46))
    })
  }

  /** Puts a box in place without animation. */
  place(slot: number, box: Box): Phaser.GameObjects.Container {
    const { colour, cap } = box
    const key = `box-${colour}-${cap}`
    paint(this.scene.textures, key, this.boxW, this.boxH, (ctx) => drawBox(ctx, colour, cap, this.boxW, this.boxH, this.slotR))
    const view = this.scene.add.container(this.boxX(slot), this.area.top, [this.scene.make.image({ key }, false).setOrigin(0)]).setDepth(510)
    this.boxes[slot] = view
    return view
  }

  /** Screws that a power-up sent ahead are already sitting in the box when it opens. */
  prefill(slot: number, box: Box): void {
    for (let i = 0; i < box.filled; i++) {
      const at = this.slotAt(slot, i, box.cap)
      const view = this.boxes[slot]
      view?.add([`head-${box.colour}`, `drive-${box.colour}`].map((frame) => this.scene.make.image({ key: SHEET, frame }, false).setPosition(at.x - this.boxX(slot), at.y - this.area.top).setScale(this.boxScale)))
    }
  }

  /** Moves a landed screw inside its box so that it leaves with it. */
  adopt(slot: number, view: ScrewView): void {
    const box = this.boxes[slot]
    if (!box) return
    box.add(view)
    view.setPosition(view.x - box.x, view.y - box.y)
    this.scene.tweens.killTweensOf(box)
    box.setY(this.area.top)
    this.scene.tweens.add({ targets: box, y: this.area.top + 4 * this.area.px, duration: 60, yoyo: true })
  }

  ship(slot: number, colour: Box['colour'], onShut: () => void): Promise<void> {
    const box = this.boxes[slot]
    if (!box) return Promise.resolve()
    this.boxes[slot] = null
    const key = `lid-${colour}`
    paint(this.scene.textures, key, this.boxW, this.boxH, (ctx) => drawLid(ctx, colour, this.boxW, this.boxH))
    const lid = this.scene.make.image({ key }, false).setPosition(this.boxW / 2, this.boxH / 2 - 26 * this.area.px).setAlpha(0).setScale(1.12)
    box.add(lid)
    return new Promise((resolve) => {
      this.scene.tweens.chain({
        targets: lid,
        tweens: [
          { y: this.boxH / 2, alpha: 1, scale: 1, duration: 110, ease: 'Quad.easeIn', onComplete: onShut },
          { targets: box, y: this.area.top + 6 * this.area.px, duration: 45, yoyo: true },
          { targets: box, y: this.area.top - this.boxH * 2.4, alpha: 0, duration: 190, ease: 'Back.easeIn', onComplete: () => {
            box.destroy()
            resolve()
          } },
        ],
      })
    })
  }

  arrive(slot: number, box: Box): Promise<void> {
    const view = this.place(slot, box)
    this.prefill(slot, box)
    view.setX(view.x + this.area.width * 0.6).setAlpha(0)
    return new Promise((resolve) => {
      this.scene.tweens.add({ targets: view, x: this.boxX(slot), alpha: 1, duration: 190, ease: 'Back.easeOut', easeParams: [1.1], onComplete: () => resolve() })
    })
  }
}
