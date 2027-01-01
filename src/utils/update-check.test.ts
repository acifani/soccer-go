import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeEach, describe, it, mock, spyOn, type Mock } from 'bun:test'
import { stripVTControlCharacters } from 'node:util'
import { checkForUpdates } from './update-check'

const pkg = { name: 'soccer-go', version: '1.4.1' }

describe('checkForUpdates', () => {
  const { TMPDIR, npm_registry } = process.env
  let log: Mock<typeof console.log>
  let body: unknown
  let requests: string[]

  const registry = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url)
      requests.push(pathname)
      return pathname.endsWith('/soccer-go')
        ? Response.json(body)
        : Response.json({}, { status: 404 })
    },
  })

  beforeEach(() => {
    process.env.TMPDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sgo-update-'))
    process.env.npm_registry = registry.url.href
    requests = []
    log = spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    mock.restore()
    fs.rmSync(process.env.TMPDIR!, { recursive: true, force: true })
    if (TMPDIR === undefined) delete process.env.TMPDIR
    else process.env.TMPDIR = TMPDIR
    if (npm_registry === undefined) delete process.env.npm_registry
    else process.env.npm_registry = npm_registry
  })

  afterAll(() => registry.stop(true))

  const notices = () => log.mock.calls.map((call) => stripVTControlCharacters(call.join(' ')))

  it('reports a newer version and asks the registry only once an hour', async () => {
    body = { 'dist-tags': { latest: '1.10.0' } }
    await checkForUpdates(pkg)
    await checkForUpdates(pkg)
    assert.equal(notices().length, 2)
    assert.match(notices()[0], /Update available for soccer-go: 1\.4\.1 → 1\.10\.0/)
    assert.deepEqual(requests, ['/soccer-go'])
  })

  for (const latest of ['1.4.1', '1.4.0']) {
    it(`stays silent when the latest version is ${latest}`, async () => {
      body = { 'dist-tags': { latest } }
      await checkForUpdates(pkg)
      assert.deepEqual(notices(), [])
      assert.equal(requests.length, 1)
    })
  }

  for (const reply of [{}, { 'dist-tags': {} }]) {
    it(`ignores and does not cache the reply ${JSON.stringify(reply)}`, async () => {
      body = reply
      await checkForUpdates(pkg)
      await checkForUpdates(pkg)
      assert.deepEqual(notices(), [])
      assert.equal(requests.length, 2)
    })
  }

  it('accepts a registry path without a trailing slash', async () => {
    process.env.npm_registry = `${registry.url.href}repo/npm`
    body = { 'dist-tags': { latest: '9.9.9' } }
    await checkForUpdates(pkg)
    assert.deepEqual(requests, ['/repo/npm/soccer-go'])
    assert.equal(notices().length, 1)
  })
})
