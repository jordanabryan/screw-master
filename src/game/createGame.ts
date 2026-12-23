import Phaser from 'phaser'
import { ScrewScene, type SceneConfig } from './scene/ScrewScene'

export interface GameHandle {
  scene: ScrewScene
  start(config: Omit<SceneConfig, 'dpr'>): void
  setPaused(paused: boolean): void
  destroy(): void
}

const MAX_DPR = 2.5

/** Owns the Phaser instance for one game view, including resizing and teardown. */
export function createGame(parent: HTMLElement): GameHandle {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const size = (): [number, number] => [Math.round(parent.clientWidth * dpr), Math.round(parent.clientHeight * dpr)]
  const [width, height] = size()
  const scene = new ScrewScene()
  let pending: SceneConfig | null = null
  let booted = false

  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, width, height, backgroundColor: '#2a1a12', banner: false, disableContextMenu: true,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
    render: { antialias: true, roundPixels: false, powerPreference: 'default' },
    audio: { noAudio: true },
    fps: { limit: 60 },
    input: { activePointers: 1 },
  })
  game.events.once(Phaser.Core.Events.READY, () => {
    booted = true
    game.scene.add('screws', scene, pending !== null, pending ?? undefined)
  })

  let timer = 0
  const observer = new ResizeObserver(() => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      const [w, h] = size()
      if (!w || !h || (w === game.scale.width && h === game.scale.height)) return
      game.scale.resize(w, h)
      if (scene.scene?.isActive()) scene.rebuild()
    }, 120)
  })
  observer.observe(parent)

  return {
    scene,
    start(config) {
      pending = { ...config, dpr }
      if (booted) game.scene.start('screws', pending)
    },
    setPaused(paused) {
      if (!booted) return
      if (paused) game.scene.pause('screws')
      else game.scene.resume('screws')
    },
    destroy() {
      window.clearTimeout(timer)
      observer.disconnect()
      game.destroy(true)
    },
  }
}
