import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, before, describe, it, mock } from 'node:test'
import { ApplicationError, ErrorCode } from '../utils/errors'

type FakeResponse = {
  ok: boolean
  status: number
  json: () => Promise<unknown>
}

type CachedApiCall = (
  url: string,
  authToken: string | undefined,
  expiry: number,
) => Promise<unknown>

const okResponse = (data: unknown, status = 200): FakeResponse => ({
  ok: true,
  status,
  json: async () => data,
})

const errorResponse = (status: number, message?: string): FakeResponse => ({
  ok: false,
  status,
  json: async () => ({ message }),
})

function stubFetch(handler: (url: string, init: RequestInit) => Promise<FakeResponse>) {
  return mock.method(globalThis, 'fetch', handler)
}

let cachedApiCall: CachedApiCall

before(async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'soccer-go-cache-index-'))
  process.env.HOME = home
  process.env.TMPDIR = home
  ;({ cachedApiCall } = await import('./index.js'))
  // Registered after the cache module's own exit handler so the cache file
  // is persisted before the temporary home is removed.
  process.on('exit', () => {
    fs.rmSync(home, { recursive: true, force: true })
  })
})

afterEach(() => {
  mock.restoreAll()
  mock.timers.reset()
})

describe('cachedApiCall', () => {
  describe('cache hit scenarios', () => {
    it('should return cached data when cache is fresh', async () => {
      mock.timers.enable({ apis: ['Date'], now: 1_700_000_000_000 })
      const cachedData = { fixtures: [{ id: 1 }] }
      const fetchMock = stubFetch(async () => okResponse(cachedData))

      const first = await cachedApiCall('https://api.example.com/fresh', 'token', 5000)
      mock.timers.tick(1000)
      const result = await cachedApiCall('https://api.example.com/fresh', 'token', 5000)

      assert.deepEqual(first, cachedData)
      assert.deepEqual(result, cachedData)
      assert.equal(fetchMock.mock.callCount(), 1)
    })

    it('should return cached data when just under expiry time', async () => {
      mock.timers.enable({ apis: ['Date'], now: 1_700_000_000_000 })
      const cachedData = { standings: [] }
      const expiry = 3600000

      const fetchMock = stubFetch(async () => okResponse(cachedData))
      await cachedApiCall('https://api.example.com/just-under', 'token', expiry)
      mock.timers.tick(expiry - 1000)
      const result = await cachedApiCall('https://api.example.com/just-under', 'token', expiry)

      assert.deepEqual(result, cachedData)
      assert.equal(fetchMock.mock.callCount(), 1)
    })
  })

  describe('cache miss scenarios', () => {
    it('should fetch from API when cache is empty', async () => {
      const apiData = { matches: [{ id: 1, status: 'FINISHED' }] }
      const fetchMock = stubFetch(async () => okResponse(apiData))

      const result = await cachedApiCall('https://api.example.com/empty', 'mytoken', 5000)
      const cached = await cachedApiCall('https://api.example.com/empty', 'mytoken', 5000)

      assert.deepEqual(result, apiData)
      assert.deepEqual(cached, apiData)
      assert.deepEqual(fetchMock.mock.calls[0].arguments, [
        'https://api.example.com/empty',
        { headers: { 'X-Auth-Token': 'mytoken' }, redirect: 'manual' },
      ])
      assert.equal(fetchMock.mock.callCount(), 1)
    })

    it('should fetch from API when cache is expired', async () => {
      mock.timers.enable({ apis: ['Date'], now: 1_700_000_000_000 })
      const expiry = 5000
      let call = 0
      const fetchMock = stubFetch(async () =>
        okResponse(call++ === 0 ? { old: 'data' } : { new: 'data' }),
      )

      const first = await cachedApiCall('https://api.example.com/expired', 'token', expiry)
      mock.timers.tick(expiry + 1000)
      const second = await cachedApiCall('https://api.example.com/expired', 'token', expiry)

      assert.deepEqual(first, { old: 'data' })
      assert.deepEqual(second, { new: 'data' })
      assert.equal(fetchMock.mock.callCount(), 2)
    })

    it('should include auth token in API request headers', async () => {
      const fetchMock = stubFetch(async () => okResponse({}))

      await cachedApiCall('https://api.example.com/auth-header', 'my-secret-token', 1000)

      assert.deepEqual(fetchMock.mock.calls[0].arguments[1], {
        headers: { 'X-Auth-Token': 'my-secret-token' },
        redirect: 'manual',
      })
    })
  })

  describe('HTTP error handling', () => {
    it('should throw API_KEY_INVALID on 400 with invalid token message', async () => {
      stubFetch(async () => errorResponse(400, 'Your API token is invalid.'))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-invalid-token', 'badtoken', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_KEY_INVALID)
          return true
        },
      )
    })

    it('should throw API_RESPONSE_400 on 400 with other error message', async () => {
      stubFetch(async () => errorResponse(400, 'Invalid league code provided'))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-400', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_400)
          assert.equal(error.extraData, 'Invalid league code provided')
          return true
        },
      )
    })

    it('should throw API_RESPONSE_429 on 429 rate limit', async () => {
      stubFetch(async () => errorResponse(429, 'Too many requests'))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-429', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_429)
          return true
        },
      )
    })

    it('should throw API_RESPONSE_500 on 500 server error', async () => {
      stubFetch(async () => errorResponse(500, 'Internal server error'))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-500', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
    })

    it('should throw API_RESPONSE_500 on 503 service unavailable', async () => {
      stubFetch(async () => errorResponse(503))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-503', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
    })

    it('should throw API_RESPONSE_500 when statusCode is null', async () => {
      stubFetch(async () => errorResponse(0))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-status-null', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
    })

    it('should throw API_RESPONSE_500 when statusCode is undefined', async () => {
      stubFetch(async () => errorResponse(0))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-status-undefined', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
    })

    it('should reject a redirect response instead of following it', async () => {
      const fetchMock = stubFetch(async () => ({
        ok: false,
        status: 302,
        json: async () => {
          throw new Error('no body')
        },
      }))

      await assert.rejects(
        cachedApiCall('https://api.example.com/redirect', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
      await assert.rejects(cachedApiCall('https://api.example.com/redirect', 'token', 1000))

      assert.equal(fetchMock.mock.callCount(), 2)
    })

    it('should not add data to cache on error', async () => {
      const fetchMock = stubFetch(async () => errorResponse(500))

      await assert.rejects(cachedApiCall('https://api.example.com/no-cache-error', 'token', 1000))
      await assert.rejects(cachedApiCall('https://api.example.com/no-cache-error', 'token', 1000))

      assert.equal(fetchMock.mock.callCount(), 2)
    })
  })

  describe('successful API responses', () => {
    it('should handle 200 OK response', async () => {
      const data = { success: true }
      stubFetch(async () => okResponse(data))

      const result = await cachedApiCall('https://api.example.com/success-200', 'token', 1000)

      assert.deepEqual(result, data)
    })

    it('should handle 201 Created response', async () => {
      const data = { id: 123 }
      stubFetch(async () => okResponse(data, 201))

      const result = await cachedApiCall('https://api.example.com/success-201', 'token', 1000)

      assert.deepEqual(result, data)
    })

    it('should handle response with array data', async () => {
      const data = [{ id: 1 }, { id: 2 }]
      stubFetch(async () => okResponse(data))

      const result = await cachedApiCall('https://api.example.com/success-array', 'token', 1000)

      assert.deepEqual(result, data)
      assert.equal(Array.isArray(result), true)
    })

    it('should handle response with string data', async () => {
      const data = 'plain text response'
      stubFetch(async () => okResponse(data))

      const result = await cachedApiCall('https://api.example.com/success-string', 'token', 1000)

      assert.equal(result, data)
    })

    it('should handle response with number data', async () => {
      const data = 42
      stubFetch(async () => okResponse(data))

      const result = await cachedApiCall('https://api.example.com/success-number', 'token', 1000)

      assert.equal(result, data)
    })

    it('should handle response with boolean data', async () => {
      const data = true
      stubFetch(async () => okResponse(data))

      const result = await cachedApiCall('https://api.example.com/success-boolean', 'token', 1000)

      assert.equal(result, data)
    })

    it('should handle response with null data', async () => {
      stubFetch(async () => okResponse(null))

      const result = await cachedApiCall('https://api.example.com/success-null', 'token', 1000)

      assert.equal(result, null)
    })
  })

  describe('auth token handling', () => {
    it('should pass undefined auth token to request', async () => {
      const fetchMock = stubFetch(async () => okResponse({}))

      await cachedApiCall('https://api.example.com/token-undefined', undefined, 1000)

      assert.deepEqual(fetchMock.mock.calls[0].arguments[1], {
        headers: { 'X-Auth-Token': '' },
        redirect: 'manual',
      })
    })

    it('should pass empty string auth token to request', async () => {
      const fetchMock = stubFetch(async () => okResponse({}))

      await cachedApiCall('https://api.example.com/token-empty', '', 1000)

      assert.deepEqual(fetchMock.mock.calls[0].arguments[1], {
        headers: { 'X-Auth-Token': '' },
        redirect: 'manual',
      })
    })
  })
})
