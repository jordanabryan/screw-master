export type SoundName =
  | 'click' | 'refuse' | 'unscrew' | 'land' | 'spare' | 'shut' | 'open' | 'cap' | 'unlock' | 'rust' | 'magnet' | 'slide'
  | 'wood' | 'metal' | 'glass' | 'heavy' | 'coin' | 'power' | 'undo' | 'star' | 'complete' | 'fail'

interface Tone {
  from: number
  to?: number
  at?: number
  length: number
  type?: OscillatorType
  gain?: number
}

/** A burst of filtered noise: scrapes, thuds and crashes. */
interface Hiss {
  length: number
  from: number
  to: number
  at?: number
  gain: number
  filter?: BiquadFilterType
}

interface Sound { tones?: Tone[]; hiss?: Hiss[] }

const chime = (notes: number[], step: number, last: number, gain: number, delay = 0): Tone[] =>
  notes.map((from, i) => ({ from, at: delay + i * step, length: i === notes.length - 1 ? last : step * 2, type: 'triangle', gain }))

const SOUNDS: Record<SoundName, Sound> = {
  click: { tones: [{ from: 520, to: 760, length: 0.06, type: 'triangle', gain: 0.35 }] },
  refuse: { tones: [{ from: 210, to: 150, length: 0.1, type: 'square', gain: 0.1 }, { from: 170, to: 120, at: 0.09, length: 0.12, type: 'square', gain: 0.1 }] },
  // A ratchet: quick rising clicks.
  unscrew: {
    tones: [0, 1, 2, 3, 4, 5].map((i) => ({ from: 900 + i * 130, to: 500 + i * 90, at: i * 0.036, length: 0.03, type: 'square', gain: 0.075 })),
    hiss: [{ length: 0.22, from: 2400, to: 5200, gain: 0.07, filter: 'bandpass' }],
  },
  land: { tones: [{ from: 1760, length: 0.16, gain: 0.2 }, { from: 2637, length: 0.1, gain: 0.1 }, { from: 420, to: 240, length: 0.05, type: 'triangle', gain: 0.35 }] },
  spare: { tones: [{ from: 1245, length: 0.2, gain: 0.16 }, { from: 1867, at: 0.03, length: 0.14, gain: 0.08 }], hiss: [{ length: 0.06, from: 5000, to: 3000, gain: 0.12, filter: 'bandpass' }] },
  shut: { tones: [{ from: 180, to: 90, length: 0.12, type: 'triangle', gain: 0.6 }, ...chime([784, 988, 1319], 0.07, 0.28, 0.24, 0.07)] },
  open: { hiss: [{ length: 0.16, from: 500, to: 1800, gain: 0.16, filter: 'bandpass' }] },
  cap: { tones: [{ from: 320, to: 1250, length: 0.08, type: 'triangle', gain: 0.45 }] },
  unlock: { tones: [{ from: 1480, length: 0.05, type: 'square', gain: 0.1 }, { from: 740, at: 0.07, length: 0.05, type: 'square', gain: 0.13 }, ...chime([988, 1480], 0.08, 0.3, 0.26, 0.13)] },
  rust: { hiss: [{ length: 0.3, from: 900, to: 2600, gain: 0.32, filter: 'bandpass' }], tones: [{ from: 160, to: 330, length: 0.24, type: 'sawtooth', gain: 0.07 }] },
  magnet: { tones: [{ from: 110, to: 620, length: 0.2, gain: 0.4 }, { from: 220, to: 1240, length: 0.2, type: 'triangle', gain: 0.14 }] },
  slide: { hiss: [{ length: 0.26, from: 420, to: 900, gain: 0.2, filter: 'bandpass' }] },
  // Panels falling: a creak or ring as they leave, then the landing below.
  wood: {
    hiss: [{ length: 0.09, from: 700, to: 300, gain: 0.3 }, { length: 0.14, from: 520, to: 160, at: 0.5, gain: 0.7 }],
    tones: [{ from: 150, to: 88, at: 0.5, length: 0.13, type: 'triangle', gain: 0.6 }, { from: 185, to: 120, at: 0.63, length: 0.08, type: 'triangle', gain: 0.25 }],
  },
  metal: {
    tones: [{ from: 523, at: 0.48, length: 0.5, gain: 0.16 }, { from: 1393, at: 0.48, length: 0.7, gain: 0.12 }, { from: 2217, at: 0.48, length: 0.4, gain: 0.07 }, { from: 1393, at: 0.64, length: 0.3, gain: 0.07 }],
    hiss: [{ length: 0.08, from: 4200, to: 2000, at: 0.48, gain: 0.3 }],
  },
  glass: { hiss: [{ length: 0.4, from: 3400, to: 8000, gain: 0.42, filter: 'highpass' }], tones: [2093, 2794, 3520, 2489, 4186].map((from, i) => ({ from, at: 0.02 + i * 0.055, length: 0.16, gain: 0.09 })) },
  heavy: { tones: [{ from: 95, to: 38, at: 0.42, length: 0.4, gain: 1 }, { from: 311, at: 0.42, length: 0.5, gain: 0.1 }], hiss: [{ length: 0.35, from: 900, to: 90, at: 0.42, gain: 0.8 }] },
  coin: { tones: [{ from: 988, length: 0.07, type: 'square', gain: 0.12 }, { from: 1319, at: 0.07, length: 0.2, type: 'square', gain: 0.12 }] },
  power: { tones: [{ from: 330, to: 1320, length: 0.3, type: 'triangle', gain: 0.35 }] },
  undo: { tones: [{ from: 880, to: 330, length: 0.18, type: 'triangle', gain: 0.35 }] },
  star: { tones: chime([784, 1175], 0.07, 0.22, 0.4) },
  complete: { tones: chime([523, 659, 784, 1047, 1319], 0.1, 0.6, 0.42) },
  fail: { tones: [392, 349, 294, 220].map((from, i) => ({ from, at: i * 0.16, length: 0.26, type: 'triangle', gain: 0.36 })) },
}

const BEAT = 60 / 104 / 2
/** An easy-going workshop shuffle: bass note and the chord picked over it. */
const BARS = [
  { bass: 98, notes: [293.66, 392, 493.88, 587.33] },
  { bass: 82.41, notes: [246.94, 329.63, 392, 493.88] },
  { bass: 65.41, notes: [261.63, 329.63, 392, 523.25] },
  { bass: 73.42, notes: [220, 293.66, 369.99, 440] },
]
const PATTERN = [0, 2, -1, 1, 3, -1, 2, 1]

/**
 * Every sound is synthesised, so there are no audio files to license or load. If Web Audio
 * is missing or blocked, every method quietly does nothing.
 */
class AudioService {
  private context: AudioContext | null = null
  private effects: GainNode | null = null
  private music: GainNode | null = null
  private noise: AudioBuffer | null = null
  private levels = { music: 0.5, sound: 0.8 }
  private timer: ReturnType<typeof setInterval> | null = null
  private nextNote = 0
  private step = 0

  /** Browsers only allow audio after a gesture, so this runs on the first touch. */
  unlock(): void {
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.effects = this.context.createGain()
        this.music = this.context.createGain()
        this.effects.connect(this.context.destination)
        this.music.connect(this.context.destination)
        const length = this.context.sampleRate
        this.noise = this.context.createBuffer(1, length, length)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
        this.applyLevels()
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
      this.updateMusic()
    } catch {
      this.context = null
    }
  }

  setLevels(music: number, sound: number): void {
    this.levels = { music, sound }
    this.applyLevels()
    this.updateMusic()
  }

  suspend(): void {
    void this.context?.suspend().catch(() => undefined)
  }

  resume(): void {
    void this.context?.resume().catch(() => undefined)
  }

  play(name: SoundName): void {
    const { context, effects } = this
    if (!context || !effects || this.levels.sound === 0 || context.state !== 'running') return
    const { tones = [], hiss = [] } = SOUNDS[name]
    for (const t of tones) this.tone(effects, context.currentTime + (t.at ?? 0), t)
    for (const h of hiss) this.scrape(effects, context.currentTime + (h.at ?? 0), h)
  }

  private applyLevels(): void {
    if (!this.context) return
    this.effects?.gain.setTargetAtTime(this.levels.sound, this.context.currentTime, 0.02)
    this.music?.gain.setTargetAtTime(this.levels.music * 0.3, this.context.currentTime, 0.08)
  }

  private tone(out: AudioNode, start: number, t: Tone): void {
    const context = this.context!
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = t.type ?? 'sine'
    osc.frequency.setValueAtTime(t.from, start)
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.length)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(t.gain ?? 0.3, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + t.length)
    osc.connect(gain).connect(out)
    osc.start(start)
    osc.stop(start + t.length + 0.02)
  }

  private scrape(out: AudioNode, start: number, h: Hiss): void {
    const context = this.context!
    const filter = context.createBiquadFilter()
    filter.type = h.filter ?? 'lowpass'
    filter.frequency.setValueAtTime(h.from, start)
    filter.frequency.exponentialRampToValueAtTime(h.to, start + h.length)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(h.gain, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + h.length)
    const air = context.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    air.connect(filter).connect(gain).connect(out)
    air.start(start, Math.random() * 0.5)
    air.stop(start + h.length + 0.02)
  }

  private updateMusic(): void {
    const wanted = this.context !== null && this.levels.music > 0
    if (wanted && !this.timer) {
      this.nextNote = this.context!.currentTime + 0.1
      this.timer = setInterval(() => this.schedule(), 200)
    } else if (!wanted && this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private schedule(): void {
    const { context, music } = this
    if (!context || !music || context.state !== 'running') return
    if (this.nextNote < context.currentTime) this.nextNote = context.currentTime + 0.05
    while (this.nextNote < context.currentTime + 0.5) {
      const beat = this.step % 8
      const bar = BARS[Math.floor(this.step / 8) % BARS.length]
      if (beat % 4 === 0) this.tone(music, this.nextNote, { from: bar.bass, length: 0.5, type: 'triangle', gain: 0.5 })
      if (PATTERN[beat] >= 0) this.tone(music, this.nextNote, { from: bar.notes[PATTERN[beat]], length: 0.42, gain: 0.3 })
      if (beat % 4 === 2) this.tone(music, this.nextNote, { from: 2100, to: 1300, length: 0.035, type: 'triangle', gain: 0.09 })
      this.nextNote += BEAT
      this.step++
    }
  }
}

export const audio = new AudioService()
