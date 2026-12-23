import Phaser from 'phaser'
import { COLOURS } from '../logic/types'
import { hexNumber, TONES } from '../config/palette'
import { SHEET } from './ScrewView'

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter

/** Shared particle emitters, created once per board and reused for every effect. */
export class Effects {
  private readonly dusts: Emitter
  private readonly sparks: Emitter
  private readonly shards: Emitter
  private readonly flakes: Emitter
  private readonly confetti: Emitter

  constructor(private readonly scene: Phaser.Scene, u: number, private readonly calm: boolean) {
    const add = (frame: string, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, depth: number): Emitter =>
      scene.add.particles(0, 0, SHEET, { frame, emitting: false, ...config }).setDepth(depth)
    this.dusts = add('puff', { lifespan: { min: 350, max: 700 }, speed: { min: 6 * u, max: 26 * u }, scale: { start: 0.4, end: 1.3 }, alpha: { start: 0.5, end: 0 }, tint: 0xf3dfc0 }, 800)
    this.sparks = add('spark', { lifespan: { min: 280, max: 560 }, speed: { min: 18 * u, max: 60 * u }, scale: { start: 0.9, end: 0 }, rotate: { min: 0, max: 180 }, tint: [0xffffff, 0xffe066, 0xffc61a] }, 9000)
    this.shards = add('shard', { lifespan: { min: 600, max: 1000 }, speedX: { min: -45 * u, max: 45 * u }, speedY: { min: -50 * u, max: 15 * u }, gravityY: 260 * u, rotate: { start: 0, end: 540 }, scale: { min: 0.5, max: 1.6 }, alpha: { start: 0.95, end: 0.3 } }, 850)
    this.flakes = add('shard', { lifespan: { min: 300, max: 600 }, speed: { min: 8 * u, max: 32 * u }, gravityY: 200 * u, rotate: { min: 0, max: 360 }, scale: { min: 0.15, max: 0.45 }, tint: [0x8b4518, 0xb05b22, 0xe89248] }, 860)
    this.confetti = add('confetti', { lifespan: { min: 1500, max: 2600 }, speedX: { min: -75 * u, max: 75 * u }, speedY: { min: -210 * u, max: -80 * u }, gravityY: 210 * u, rotate: { start: 0, end: 720 }, scale: { min: 0.7, max: 1.3 }, tint: COLOURS.map((c) => hexNumber(TONES[c].face)) }, 9500)
  }

  private count(n: number): number {
    return this.calm ? Math.ceil(n / 3) : n
  }
  dust(x: number, y: number, n = 3): void { this.dusts.emitParticleAt(x, y, this.count(n)) }
  sparkle(x: number, y: number, n = 10): void { this.sparks.emitParticleAt(x, y, this.count(n)) }
  rust(x: number, y: number): void { this.flakes.emitParticleAt(x, y, this.count(16)) }

  /** Breaks glass at the given points across the panel. */
  shatter(points: Array<{ x: number; y: number }>): void {
    for (const p of points) this.shards.emitParticleAt(p.x, p.y, this.count(3))
  }

  celebrate(width: number, height: number): void {
    if (this.calm) return this.sparkle(width / 2, height / 2, 24)
    for (const [x, delay] of [[0.15, 0], [0.85, 140], [0.5, 300]]) this.scene.time.delayedCall(delay, () => this.confetti.emitParticleAt(width * x, height * 0.7, 45))
  }
}
