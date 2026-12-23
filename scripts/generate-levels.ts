/**
 * Builds src/levels/*.json from the specs. Every level is solved and validated before it is kept.
 *   npm run levels            everything
 *   npm run levels -- 12 30   only these level numbers (101 and up are daily challenges)
 */
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import type { LevelData } from '../src/game/logic/types'
import { generate } from './builder'
import { DAILY, DAILY_COUNT, SPECS, specFor } from './level-specs'

const folder = fileURLToPath(new URL('../src/levels/', import.meta.url))
const args = process.argv.slice(2)

if (args[0] === '--worker') {
  process.stdout.write(JSON.stringify(args.slice(1).map((n) => generate(Number(n)))))
} else {
  const ids = args.length ? args.map(Number) : [...SPECS.map((_, i) => i + 1), ...Array.from({ length: DAILY_COUNT }, (_, i) => DAILY + 1 + i)]
  const results = new Map<number, LevelData>()
  const queue = [...ids]
  const work = async (): Promise<void> => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      const out = await new Promise<string | null>((resolve, reject) => execFile(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), '--worker', String(id)], { maxBuffer: 1e8 }, (e, stdout) => (e ? reject(e) : resolve(stdout)))).catch(() => null)
      if (!out) {
        console.log(`${String(id).padStart(3)}  FAILED`)
        process.exitCode = 1
        continue
      }
      const [{ level, rate }] = JSON.parse(out) as Array<{ level: LevelData; rate: number }>
      const spec = specFor(id)
      const off = rate < spec.casual[0] || rate > spec.casual[1] ? `  outside ${spec.casual.join('-')}` : ''
      console.log(`${String(id).padStart(3)}  panels ${level.panels.length}  screws ${level.panels.reduce((n, p) => n + p.screws.length, 0)}  par ${level.par}  casual ${rate.toFixed(2)}${off}`)
      results.set(id, level)
    }
  }
  // Leave a couple of cores for the rest of the computer.
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 2) }, work))
  for (const [name, wanted] of [['levels', (id: number) => id <= DAILY], ['daily', (id: number) => id > DAILY]] as const) {
    const file = `${folder}${name}.json`
    const all = new Map<number, LevelData>(existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as LevelData[]).map((l) => [l.id, l]) : [])
    for (const [id, level] of results) if (wanted(id)) all.set(id, level)
    writeFileSync(file, `[\n${[...all.values()].sort((a, b) => a.id - b.id).map((l) => JSON.stringify(l)).join(',\n')}\n]\n`)
  }
}
