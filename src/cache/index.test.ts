import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  it,
  mock,
  setSystemTime,
  spyOn,
} from 'bun:test'
import { ApplicationError, ErrorCode } from '../utils/errors'
import { cachedApiCall } from './index'

const okResponse = (data: unknown, status = 200) => Response.json(data, { status })

function errorResponse(status: number | null | undefined, message?: string) {
  const response = Response.json({ message }, { status: status ?? 500 })
  if (status == null) Object.defineProperty(response, 'status', { value: status })
  return response
}

function stubFetch(handler: (url: string, init: RequestInit) => Promise<Response>) {
  const fetchMock: typeof fetch = Object.assign(
    async (input: string | URL | Request, init?: BunFetchRequestInit) =>
      handler(String(input), init ?? {}),
    { preconnect: () => {} },
  )
  return spyOn(globalThis, 'fetch').mockImplementation(fetchMock)
}

let home: string

beforeAll(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'soccer-go-cache-index-'))
})

afterAll(() => {
  fs.rmSync(home, { recursive: true, force: true })
})

beforeEach(() => {
  spyOn(os, 'homedir').mockImplementation(() => home)
})

afterEach(() => {
  mock.restore()
  setSystemTime()
})

describe('cache initialization', () => {
  it('does not touch the filesystem on import', () => {
    assert.deepEqual(fs.readdirSync(home), [])
  })
})

describe('cachedApiCall', () => {
  describe('cache hit scenarios', () => {
    it('should return cached data when cache is fresh', async () => {
      setSystemTime(1_700_000_000_000)
      const cachedData = { fixtures: [{ id: 1 }] }
      const fetchMock = stubFetch(async () => okResponse(cachedData))

      const first = await cachedApiCall('https://api.example.com/fresh', 'token', 5000)
      setSystemTime(1_700_000_000_000 + 1000)
      const result = await cachedApiCall('https://api.example.com/fresh', 'token', 5000)

      assert.deepEqual(first, cachedData)
      assert.deepEqual(result, cachedData)
      assert.equal(fetchMock.mock.calls.length, 1)
    })

    it('should return cached data when just under expiry time', async () => {
      setSystemTime(1_700_000_000_000)
      const cachedData = { standings: [] }
      const expiry = 3600000

      const fetchMock = stubFetch(async () => okResponse(cachedData))
      await cachedApiCall('https://api.example.com/just-under', 'token', expiry)
      setSystemTime(1_700_000_000_000 + expiry - 1000)
      const result = await cachedApiCall('https://api.example.com/just-under', 'token', expiry)

      assert.deepEqual(result, cachedData)
      assert.equal(fetchMock.mock.calls.length, 1)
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
      assert.deepEqual(fetchMock.mock.calls[0], [
        'https://api.example.com/empty',
        { headers: { 'X-Auth-Token': 'mytoken' } },
      ])
      assert.equal(fetchMock.mock.calls.length, 1)
    })

    it('should fetch from API when cache is expired', async () => {
      setSystemTime(1_700_000_000_000)
      const expiry = 5000
      let call = 0
      const fetchMock = stubFetch(async () =>
        okResponse(call++ === 0 ? { old: 'data' } : { new: 'data' }),
      )

      const first = await cachedApiCall('https://api.example.com/expired', 'token', expiry)
      setSystemTime(1_700_000_000_000 + expiry + 1000)
      const second = await cachedApiCall('https://api.example.com/expired', 'token', expiry)

      assert.deepEqual(first, { old: 'data' })
      assert.deepEqual(second, { new: 'data' })
      assert.equal(fetchMock.mock.calls.length, 2)
    })

    it('should include auth token in API request headers', async () => {
      const fetchMock = stubFetch(async () => okResponse({}))

      await cachedApiCall('https://api.example.com/auth-header', 'my-secret-token', 1000)

      assert.deepEqual(fetchMock.mock.calls[0][1], {
        headers: { 'X-Auth-Token': 'my-secret-token' },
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
      stubFetch(async () => errorResponse(null))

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
      stubFetch(async () => errorResponse(undefined))

      await assert.rejects(
        cachedApiCall('https://api.example.com/error-status-undefined', 'token', 1000),
        (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_RESPONSE_500)
          return true
        },
      )
    })

    it('should not add data to cache on error', async () => {
      const fetchMock = stubFetch(async () => errorResponse(500))

      await assert.rejects(cachedApiCall('https://api.example.com/no-cache-error', 'token', 1000))
      await assert.rejects(cachedApiCall('https://api.example.com/no-cache-error', 'token', 1000))

      assert.equal(fetchMock.mock.calls.length, 2)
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

      assert.deepEqual(fetchMock.mock.calls[0][1], {
        headers: { 'X-Auth-Token': '' },
      })
    })

    it('should pass empty string auth token to request', async () => {
      const fetchMock = stubFetch(async () => okResponse({}))

      await cachedApiCall('https://api.example.com/token-empty', '', 1000)

      assert.deepEqual(fetchMock.mock.calls[0][1], {
        headers: { 'X-Auth-Token': '' },
      })
    })
  })
})
