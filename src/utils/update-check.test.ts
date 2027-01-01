import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test'
import { stripVTControlCharacters } from 'node:util'
import { checkForUpdates } from './update-check'

const pkg = { name: 'soccer-go', version: '1.4.1' }

describe('checkForUpdates', () => {
  const { TMPDIR, npm_registry } = process.env
  let log: ReturnType<typeof mock.method>
  let body: unknown
  let requests: string[]
  let server: http.Server
  let registryUrl: string

  before(async () => {
    server = http.createServer((request, response) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost')
      requests.push(pathname)
      if (pathname.endsWith('/soccer-go')) {
        response.setHeader('content-type', 'application/json')
        response.end(JSON.stringify(body))
      } else {
        response.statusCode = 404
        response.end('{}')
      }
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as AddressInfo
    registryUrl = 'http://127.0.0.1:' + port + '/'
  })

  after(async () => {
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  beforeEach(() => {
    process.env.TMPDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sgo-update-'))
    process.env.npm_registry = registryUrl
    requests = []
    log = mock.method(console, 'log', () => {})
  })

  afterEach(() => {
    mock.restoreAll()
    fs.rmSync(process.env.TMPDIR!, { recursive: true, force: true })
    if (TMPDIR === undefined) delete process.env.TMPDIR
    else process.env.TMPDIR = TMPDIR
    if (npm_registry === undefined) delete process.env.npm_registry
    else process.env.npm_registry = npm_registry
  })

  const notices = () =>
    log.mock.calls.map((call) => stripVTControlCharacters(call.arguments.join(' ')))

  it('reports a newer version and asks the registry only once an hour', async () => {
    body = { 'dist-tags': { latest: '1.10.0' } }
    await checkForUpdates(pkg)
    await checkForUpdates(pkg)
    assert.equal(notices().length, 2)
    assert.match(notices()[0], /Update available for soccer-go: 1\.4\.1 → 1\.10\.0/)
    assert.deepEqual(requests, ['/soccer-go'])
  })

  for (const latest of ['1.4.1', '1.4.0']) {
    it('stays silent when the latest version is ' + latest, async () => {
      body = { 'dist-tags': { latest } }
      await checkForUpdates(pkg)
      assert.deepEqual(notices(), [])
      assert.equal(requests.length, 1)
    })
  }

  for (const reply of [{}, { 'dist-tags': {} }]) {
    it('ignores and does not cache the reply ' + JSON.stringify(reply), async () => {
      body = reply
      await checkForUpdates(pkg)
      await checkForUpdates(pkg)
      assert.deepEqual(notices(), [])
      assert.equal(requests.length, 2)
    })
  }

  it('accepts a registry path without a trailing slash', async () => {
    process.env.npm_registry = registryUrl + 'repo/npm'
    body = { 'dist-tags': { latest: '9.9.9' } }
    await checkForUpdates(pkg)
    assert.deepEqual(requests, ['/repo/npm/soccer-go'])
    assert.equal(notices().length, 1)
  })
})
