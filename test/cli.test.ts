import { test, afterAll, beforeAll } from 'bun:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { stripVTControlCharacters } from 'node:util'
import { version } from '../package.json'
import { seedAppCache, offlineEnv } from './fixtures'

import { buildStandalone, buildPackage } from '../build'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sgo-smoke-'))
let binary: string
beforeAll(async () => {
  for (let dir = root; dir !== path.dirname(dir); dir = path.dirname(dir)) {
    assert(!fs.existsSync(path.join(dir, 'node_modules')), `Use a TMPDIR outside ${dir}`)
  }
  const outfile = await buildStandalone(process.env.ARTIFACT_DIR ?? root)
  binary = path.join(root, path.basename(outfile))
  if (binary !== outfile) fs.copyFileSync(outfile, binary)
}, 120000)

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

const normalize = (text: string) => stripVTControlCharacters(text).replace(/\r\n?/g, '\n').trim()

async function smoke(command: string[]) {
  const home = fs.mkdtempSync(path.join(root, 'home-'))
  const env = offlineEnv(home)
  const output: string[] = []
  const cache = seedAppCache(home)
  function check(args: string, code: number, ...expected: string[]) {
    const run = Bun.spawnSync([...command, ...args.split(' ')], { cwd: home, env, timeout: 10000 })
    const text = normalize(`${run.stdout}\n${run.stderr}`)
    assert.equal(run.exitCode, code, `${args}: ${text}`)
    for (const part of expected) assert.ok(text.includes(part), `${args}: missing ${part}\n${text}`)
    assert.doesNotMatch(text, /HOSTILE_PRELOAD_MARKER/)
    // On macOS, Bun formats dates with the system's locale data and Node.js with its own.
    if (process.platform !== 'darwin' || !text.includes('│ Date ')) output.push(text)
    return text
  }

  assert.equal(check('--version', 0), version)
  check('--help', 0, 'Usage:', 'Examples:', 'sgo standings PL')
  check('standings --help', 0, 'Example:', 'Print Serie A table')
  check('bogus-command', 1, "unknown command 'bogus-command'")
  delete env.SOCCER_GO_API_KEY
  const missing = check(
    'standings PL',
    1,
    'SOCCER_GO_API_KEY environment variable not set.',
    'export SOCCER_GO_API_KEY=',
  )

  fs.writeFileSync(path.join(home, '.env'), 'SOCCER_GO_API_KEY=from-dotenv')
  fs.writeFileSync(path.join(home, 'bunfig.toml'), 'preload = ["./preload.mjs"]')
  fs.writeFileSync(path.join(home, 'preload.mjs'), 'console.log("HOSTILE_PRELOAD_MARKER")')
  assert.equal(check('standings PL', 1), missing)

  env.SOCCER_GO_API_KEY = 'offline'
  const standings = check('standings PL', 0, '█', 'Manchester City', 'Arsenal FC', 'Pts', 'MP')
  assert.doesNotMatch(standings, /Update available/)
  check('scorers PL', 0, '█', 'Erling Haaland', 'Mohamed Salah', 'Goals', 'Assists')
  check('matchday PL', 0, '█', 'Arsenal FC', 'Liverpool FC', 'Finished', 'Scheduled')
  env.LC_ALL = 'de_DE.UTF-8'
  if (process.platform !== 'win32') check('matchday PL', 0, '10. Jan. 2026')
  delete env.LC_ALL
  check('team PL arsenal -f -p', 0, '█', 'Arsenal FC', 'Bukayo Saka', 'Position')
  check('standings ZZ', 1, 'Could not find league with code "ZZ".')
  check('team PL nonexistentteam -f -p', 1, 'Could not find team "nonexistentteam".')
  assert.deepEqual(await Bun.file(cache.file).json(), cache.entries)

  const updates = path.join(home, 'update-check', 'soccer-go-latest.json')
  await Bun.write(updates, JSON.stringify({ latest: '9.9.9', lastUpdate: Date.now() }))
  check('standings PL', 0, 'Update available for soccer-go', `${version} → 9.9.9`)

  // A registry that accepts the request but never answers must not keep the CLI alive.
  fs.unlinkSync(updates)
  let requested = false
  const registry = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch() {
      requested = true
      return new Promise<Response>(() => {})
    },
  })
  try {
    env.npm_registry = registry.url.href
    const child = Bun.spawn([...command, 'standings', 'PL'], {
      cwd: home,
      env,
      timeout: 5000,
      stderr: 'pipe',
    })
    const text = await new Response(child.stdout).text()
    assert.equal(await child.exited, 0)
    assert(requested, 'Expected a registry request')
    assert.match(text, /Manchester City/)
    output.push(normalize(text))
  } finally {
    registry.stop(true)
  }

  if (process.platform !== 'win32') {
    let prompt = ''
    const decoder = new TextDecoder()
    const child = Bun.spawn(command, {
      cwd: home,
      env,
      timeout: 10000,
      terminal: {
        cols: 120,
        rows: 40,
        data(terminal, bytes) {
          const ready = prompt.includes('Choose a league')
          prompt += decoder.decode(bytes, { stream: true })
          if (!ready && prompt.includes('Choose a league')) terminal.write('\x03')
        },
      },
    })
    assert.equal(await child.exited, 0)
    child.terminal?.close()
    assert.match(prompt, /█▀▀/)
    assert.match(prompt, /Choose a league/)
    output.push(normalize(prompt))
  }
  return output
}

test('standalone CLI works without a runtime or installed packages', async () => {
  const output = await smoke([binary])
  const node = Bun.which('node')
  // The official Bun image links "node" to Bun.
  if (node && fs.realpathSync(node) !== process.execPath) {
    assert.deepEqual(output, await smoke([node, await buildPackage(root)]))
  }
}, 60000)
