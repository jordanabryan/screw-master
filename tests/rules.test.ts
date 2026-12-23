import { describe, expect, it } from 'vitest'
import { begin, deliver, isStanding, isWon, prepare, remove, trayUsed, type Outcome } from '@/game/logic/rules'
import type { LevelData } from '@/game/logic/types'
import { level, plank, screw } from './helpers'

const start = (data: LevelData) => {
  const l = prepare(data)
  return { l, st: begin(l) }
}
const ok = (r: ReturnType<typeof remove>): Outcome => {
  if (typeof r === 'string') throw new Error(`refused: ${r}`)
  return r
}
const boxes = (...list: string[]) => list.map((s) => ({ colour: s.split(':')[0] as 'red', cap: Number(s.split(':')[1]) }))

describe('panels', () => {
  const stacked = level([plank(0, [screw(-30, 'red'), screw(30, 'red')]), { ...plank(0, [screw(0, 'red')]), w: 20, h: 40, x: 30, screws: [{ x: 0, y: 14, colour: 'red' }] }], { boxes: boxes('red:4') })

  it('block the screws beneath them until they fall', () => {
    const { l, st } = start(stacked)
    expect(remove(l, st, 1, 3)).toBe('blocked')
    const next = ok(remove(l, st, 2, 3))
    expect(next.events.some((e) => e.type === 'fall' && e.panel === 1)).toBe(true)
    expect(typeof remove(l, next.state, 1, 3)).toBe('object')
  })

  it('only fall once every screw is out', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'red'), screw(30, 'red')])], { boxes: boxes('red:2') }))
    const one = ok(remove(l, st, 0, 3)).state
    expect(isStanding(one, 0)).toBe(true)
    expect(isWon(ok(remove(l, one, 1, 3)).state)).toBe(true)
  })

  it('cannot be unscrewed when heavy and loaded, even if the screws are clear', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'red')], { kind: 'heavy' }), plank(12, [screw(30, 'red')])], { boxes: boxes('red:2') }))
    expect(remove(l, st, 0, 3)).toBe('heavy')
    expect(typeof remove(l, ok(remove(l, st, 1, 3)).state, 0, 3)).toBe('object')
  })

  it('slide after each removal and cover different screws', () => {
    const slider = { ...plank(0, [{ x: 0, y: 14, colour: 'red' as const }]), w: 20, h: 40, x: -30, move: [60, 0] as [number, number] }
    const { l, st } = start(level([plank(0, [screw(-30, 'red'), screw(0, 'red'), screw(30, 'red')]), slider], { boxes: boxes('red:4') }))
    expect(remove(l, st, 0, 3)).toBe('blocked')
    const next = ok(remove(l, st, 1, 3)).state
    expect(remove(l, next, 2, 3)).toBe('blocked')
    expect(typeof remove(l, next, 0, 3)).toBe('object')
  })
})

describe('boxes and the spare tray', () => {
  it('take screws with no open box, up to the limit', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'blue'), screw(0, 'blue'), screw(30, 'red')])], { boxes: boxes('red:1', 'blue:2') }))
    const one = ok(remove(l, st, 0, 1)).state
    expect(one.tray).toEqual([0])
    expect(remove(l, one, 1, 1)).toBe('full')
  })

  it('open the next box when one is full, and empty the tray into it', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'blue'), screw(0, 'blue'), screw(30, 'red')])], { boxes: boxes('red:1', 'blue:2') }))
    const { state, events } = ok(remove(l, ok(remove(l, st, 0, 3)).state, 2, 3))
    expect(events.map((e) => e.type)).toEqual(['out', 'ship', 'arrive', 'transfer'])
    expect(state.tray).toEqual([])
    expect(state.open[0]).toMatchObject({ colour: 'blue', filled: 1 })
  })

  it('give bolts two spaces', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'blue', { kind: 'bolt' }), screw(30, 'red')])], { boxes: boxes('red:1', 'blue:1') }))
    expect(remove(l, st, 0, 1)).toBe('full')
    expect(trayUsed(l, ok(remove(l, st, 0, 2)).state)).toBe(2)
  })
})

describe('special screws', () => {
  it('locked ones wait for their key', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'red', { kind: 'locked', key: 1 }), screw(30, 'red')])], { boxes: boxes('red:2') }))
    expect(remove(l, st, 0, 3)).toBe('locked')
    const next = ok(remove(l, st, 1, 3))
    expect(next.events).toContainEqual({ type: 'unlock', screw: 0, key: 1 })
    expect(typeof remove(l, next.state, 0, 3)).toBe('object')
  })

  it('rusted ones come out last', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'red', { kind: 'rusted' }), screw(30, 'red')])], { boxes: boxes('red:2') }))
    expect(remove(l, st, 0, 3)).toBe('rusted')
    expect(typeof remove(l, ok(remove(l, st, 1, 3)).state, 0, 3)).toBe('object')
  })

  it('magnetic pairs leave together, and only when both can', () => {
    const pair = [plank(-30, [screw(0, 'red', { kind: 'magnetic', pair: 1 })]), plank(30, [screw(0, 'red', { kind: 'magnetic', pair: 0 })])]
    const free = start(level(pair, { boxes: boxes('red:2') }))
    expect(isWon(ok(remove(free.l, free.st, 0, 3)).state)).toBe(true)
    const held = start(level([...pair, plank(30, [screw(30, 'red')])], { boxes: boxes('red:3') }))
    expect(remove(held.l, held.st, 0, 3)).toBe('partner')
  })
})

describe('power-up deliveries', () => {
  it('fill a box that is still in the queue, so the counts stay right', () => {
    const { l, st } = start(level([plank(0, [screw(-30, 'blue'), screw(0, 'blue'), screw(30, 'red')])], { boxes: boxes('red:1', 'blue:2') }))
    const sent = deliver(l, st, [0]).state
    expect(sent.queue[0]).toMatchObject({ colour: 'blue', filled: 1 })
    expect(isWon(ok(remove(l, ok(remove(l, sent, 2, 0)).state, 1, 0)).state)).toBe(true)
  })
})
