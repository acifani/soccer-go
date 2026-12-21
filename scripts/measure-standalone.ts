import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { version } from '../package.json'
import { buildStandalone } from './build-standalone'
import { seedAppCache, offlineEnv } from './standalone/fixtures'

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '15' },
    warmups: { type: 'string', default: '2' },
    help: { type: 'boolean', short: 'h' },
  },
})
if (values.help) {
  console.log('bun run measure:bin [--runs 15] [--warmups 2]')
  process.exit(0)
}

const runs = Number(values.runs)
const warmups = Number(values.warmups)
assert(Number.isInteger(runs) && runs > 0 && Number.isInteger(warmups) && warmups >= 0)
const home = mkdtempSync(join(tmpdir(), 'sgo-measure-'))
const env = offlineEnv(home)

try {
  const node = Bun.which('node')
  assert(
    node && (await Bun.file('lib/src/index.js').exists()),
    'Install Node and run bun run build first',
  )
  const commands = new Map([['node', [node, resolve('lib/src/index.js')]]])
  for (const mode of ['standard', 'trim', 'aot', 'aot-trim'] as const) {
    const { outfile, bytes } = await buildStandalone({ mode, outdir: join(home, mode) })
    commands.set(mode, [outfile])
    const xz =
      Bun.which('xz') && Bun.spawnSync(['xz', '-9c', outfile], { maxBuffer: 128 * 1024 ** 2 })
    if (xz) assert(xz.success, xz.stderr.toString())
    console.log(mode, bytes, 'bytes', xz ? `(${xz.stdout.length} compressed)` : '')
  }

  seedAppCache(home)
  for (const args of [['--version'], ['standings', 'PL']]) {
    const samples = new Map<string, number[]>()
    for (let i = -warmups; i < runs; i++) {
      for (const [name, command] of commands) {
        const start = performance.now()
        const result = Bun.spawnSync([...command, ...args], { cwd: home, env, timeout: 5000 })
        const ms = performance.now() - start
        assert(result.success, result.stderr.toString())
        assert(result.stdout.includes(args.length === 1 ? version : 'Manchester City'))
        if (!samples.has(name)) samples.set(name, [])
        if (i >= 0) samples.get(name)!.push(ms)
      }
    }
    for (const [name, times] of samples) {
      times.sort((a, b) => a - b)
      const median = (times[Math.floor((runs - 1) / 2)] + times[Math.floor(runs / 2)]) / 2
      console.log(name, args.join(' '), median.toFixed(1), 'ms median')
    }
  }
} finally {
  rmSync(home, { recursive: true, force: true })
}
