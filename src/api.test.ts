import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeEach, describe, it, mock, spyOn } from 'bun:test'
import * as nanospinner from 'nanospinner'
import * as api from './api'
import * as cache from './cache'
import cfg from './config'
import { ApplicationError, ErrorCode } from './utils/errors'
import { Team } from './models'

const originalToken = cfg.authToken
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'soccer-go-api-'))

let spinner: {
  created: string[]
  start: number
  success: number
  error: number
  clear: number
}

beforeEach(() => {
  spinner = { created: [], start: 0, success: 0, error: 0, clear: 0 }
  const instance = nanospinner.createSpinner()
  for (const method of ['start', 'success', 'error', 'clear'] as const) {
    spyOn(instance, method).mockImplementation(() => {
      spinner[method]++
      return instance
    })
  }
  spyOn(nanospinner, 'createSpinner').mockImplementation((message?: string) => {
    spinner.created.push(message ?? '')
    return instance
  })
  spyOn(os, 'homedir').mockReturnValue(home)
  spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected network request'))

  cfg.authToken = 'test-token'
})

afterEach(() => {
  cfg.authToken = originalToken
  mock.restore()
})

afterAll(() => {
  fs.rmSync(home, { recursive: true, force: true })
})

describe('API functions', () => {
  describe('getMatchday', () => {
    it('should fetch fixtures for date range (3 days before, 4 days after)', async () => {
      const mockMatches = [
        { id: 1, status: 'FINISHED' },
        { id: 2, status: 'SCHEDULED' },
      ]
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({
        matches: mockMatches,
      }))

      const result = await api.getMatchday('PL')

      assert.deepEqual(result, mockMatches)
      assert.match(
        String(cached.mock.calls[0][0]),
        /competitions\/PL\/matches\?dateFrom=.+&dateTo=.+/,
      )
      assert.equal(cached.mock.calls[0][1], 'test-token')
      assert.equal(cached.mock.calls[0][2], 300000)
      assert.equal(spinner.success, 1)
      assert.equal(spinner.clear, 1)
    })

    it('should show spinner during API call', async () => {
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ matches: [] }))

      await api.getMatchday('PD')

      assert.deepEqual(spinner.created, ['Fetching matchday...'])
      assert.equal(spinner.start, 1)
    })
  })

  describe('getTeam', () => {
    it('should fetch team by ID', async () => {
      const mockTeam = { id: 57, name: 'Arsenal', shortName: 'Arsenal' }
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => mockTeam)

      const result = await api.getTeam(57)

      assert.deepEqual(result, mockTeam)
      assert.deepEqual(cached.mock.calls[0], [
        'https://api.football-data.org/v4/teams/57',
        'test-token',
        604800000,
      ])
    })

    it('should show spinner with correct message', async () => {
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ id: 1, name: 'Test' }))

      await api.getTeam(1)

      assert.deepEqual(spinner.created, ['Fetching team...'])
    })
  })

  describe('getTeamFixtures', () => {
    it('should fetch fixtures using team links', async () => {
      const mockTeam = new Team({
        id: 57,
        name: 'Arsenal',
        shortName: 'Arsenal',
        tla: 'ARS',
        crest: 'url',
        clubColors: 'Red / White',
        venue: 'Emirates',
        founded: null,
        website: null,
        coach: null,
        runningCompetitions: [],
        squad: [],
      })

      const mockMatches = [{ id: 1, status: 'SCHEDULED' }]
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({
        matches: mockMatches,
      }))

      const result = await api.getTeamFixtures(mockTeam)

      assert.deepEqual(result, mockMatches)
      assert.match(String(cached.mock.calls[0][0]), /\/teams\/57\/matches/)
      assert.equal(cached.mock.calls[0][1], 'test-token')
      assert.equal(cached.mock.calls[0][2], 300000)
    })

    it('should show correct spinner message', async () => {
      const mockTeam = new Team({
        id: 1,
        name: 'Test',
        shortName: 'Test',
        tla: 'TST',
        crest: '',
        clubColors: '',
        venue: '',
        founded: null,
        website: null,
        coach: null,
        runningCompetitions: [],
        squad: [],
      })
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ matches: [] }))

      await api.getTeamFixtures(mockTeam)

      assert.deepEqual(spinner.created, ['Fetching team fixtures...'])
    })
  })

  describe('getCompetitionTeams', () => {
    it('should fetch all teams in competition', async () => {
      const mockTeams = [
        { id: 1, name: 'Team A' },
        { id: 2, name: 'Team B' },
      ]
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({
        teams: mockTeams,
      }))

      const result = await api.getCompetitionTeams('PL')

      assert.deepEqual(result, mockTeams)
      assert.deepEqual(cached.mock.calls[0], [
        'https://api.football-data.org/v4/competitions/PL/teams',
        'test-token',
        2592000000,
      ])
    })
  })

  describe('getStandings', () => {
    it('should fetch and filter TOTAL standings', async () => {
      const mockStandings = [
        { type: 'TOTAL', stage: 'REGULAR', group: '', table: [] },
        { type: 'HOME', stage: 'REGULAR', group: '', table: [] },
        { type: 'AWAY', stage: 'REGULAR', group: '', table: [] },
      ]
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({
        standings: mockStandings,
      }))

      const result = await api.getStandings('PL')

      assert.equal(result.length, 1)
      assert.equal(result[0].type, 'TOTAL')
      assert.deepEqual(cached.mock.calls[0], [
        'https://api.football-data.org/v4/competitions/PL/standings',
        'test-token',
        3600000,
      ])
    })

    it('should handle empty standings array', async () => {
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ standings: [] }))

      const result = await api.getStandings('BL1')

      assert.deepEqual(result, [])
    })

    it('should handle undefined standings', async () => {
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({}))

      const result = await api.getStandings('SA')

      assert.equal(result, undefined)
    })
  })

  describe('getTeamId', () => {
    it('should find team by exact name match', async () => {
      const mockTeams = [
        { id: 57, name: 'Arsenal FC' },
        { id: 61, name: 'Chelsea FC' },
      ]
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ teams: mockTeams }))

      const result = await api.getTeamId('Arsenal', 'PL')

      assert.equal(result, 57)
    })

    it('should find team by partial name match (case insensitive)', async () => {
      const mockTeams = [
        { id: 65, name: 'Manchester City FC' },
        { id: 66, name: 'Manchester United FC' },
      ]
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ teams: mockTeams }))

      const result = await api.getTeamId('city', 'PL')

      assert.equal(result, 65)
    })

    it('should trim whitespace from team name', async () => {
      const mockTeams = [{ id: 86, name: 'Real Madrid CF' }]
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ teams: mockTeams }))

      const result = await api.getTeamId('  real madrid  ', 'PD')

      assert.equal(result, 86)
    })

    it('should throw TEAM_NOT_FOUND when team does not exist', async () => {
      const mockTeams = [{ id: 1, name: 'Team A' }]
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ teams: mockTeams }))

      await assert.rejects(api.getTeamId('NonExistent', 'PL'), (error: unknown) => {
        assert.ok(error instanceof ApplicationError)
        assert.equal(error.code, ErrorCode.TEAM_NOT_FOUND)
        assert.equal(error.extraData, 'NonExistent')
        return true
      })
    })
  })

  describe('getScorers', () => {
    it('should fetch top scorers for a league', async () => {
      const mockScorersResponse = {
        count: 2,
        scorers: [
          {
            player: { id: 38101, name: 'Erling Haaland' },
            team: { id: 65, name: 'Manchester City FC', shortName: 'Man City' },
            goals: 20,
            assists: 4,
            penalties: 2,
            playedMatches: 21,
          },
          {
            player: { id: 175994, name: 'Thiago Rodrigues' },
            team: { id: 402, name: 'Brentford FC', shortName: 'Brentford' },
            goals: 16,
            assists: 1,
            penalties: 5,
            playedMatches: 21,
          },
        ],
      }
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(
        async () => mockScorersResponse,
      )

      const result = await api.getScorers('PL')

      assert.deepEqual(result, mockScorersResponse)
      assert.deepEqual(cached.mock.calls[0], [
        'https://api.football-data.org/v4/competitions/PL/scorers',
        'test-token',
        3600000,
      ])
      assert.equal(spinner.success, 1)
      assert.equal(spinner.clear, 1)
    })

    it('should show spinner during API call', async () => {
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({ count: 0, scorers: [] }))

      await api.getScorers('SA')

      assert.deepEqual(spinner.created, ['Fetching top scorers...'])
      assert.equal(spinner.start, 1)
    })

    it('should fetch scorers for different leagues', async () => {
      const cached = spyOn(cache, 'cachedApiCall').mockImplementation(async () => ({
        count: 1,
        scorers: [],
      }))

      await api.getScorers('BL1')

      assert.deepEqual(cached.mock.calls[0], [
        'https://api.football-data.org/v4/competitions/BL1/scorers',
        'test-token',
        3600000,
      ])
    })
  })

  describe('error handling', () => {
    it('should throw API_KEY_MISSING when no auth token and not in CI', async () => {
      const originalCi = process.env.CI
      try {
        cfg.authToken = undefined
        delete process.env.CI

        await assert.rejects(api.getMatchday('PL'), (error: unknown) => {
          assert.ok(error instanceof ApplicationError)
          assert.equal(error.code, ErrorCode.API_KEY_MISSING)
          return true
        })
        assert.equal(spinner.error, 1)
      } finally {
        if (originalCi === undefined) {
          delete process.env.CI
        } else {
          process.env.CI = originalCi
        }
      }
    })

    it('should throw NETWORK_UNREACHABLE on ENOTFOUND error', async () => {
      const networkError: NodeJS.ErrnoException = {
        name: 'Error',
        message: 'ENOTFOUND',
        code: 'ENOTFOUND',
        errno: -3008,
        syscall: 'getaddrinfo',
      }
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => {
        throw networkError
      })

      await assert.rejects(api.getTeam(1), (error: unknown) => {
        assert.ok(error instanceof ApplicationError)
        assert.equal(error.code, ErrorCode.NETWORK_UNREACHABLE)
        return true
      })
      assert.equal(spinner.error, 1)
    })

    it('should throw NETWORK_UNREACHABLE when fetch wraps the ENOTFOUND cause', async () => {
      const dnsError: NodeJS.ErrnoException = {
        name: 'Error',
        message: 'getaddrinfo ENOTFOUND api.football-data.org',
        code: 'ENOTFOUND',
        errno: -3008,
        syscall: 'getaddrinfo',
      }
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => {
        throw new TypeError('fetch failed', { cause: dnsError })
      })

      await assert.rejects(api.getTeam(1), (error: unknown) => {
        assert.ok(error instanceof ApplicationError)
        assert.equal(error.code, ErrorCode.NETWORK_UNREACHABLE)
        return true
      })
      assert.equal(spinner.error, 1)
    })

    it('should throw NETWORK_UNREACHABLE when fetch wraps the EAI_AGAIN cause', async () => {
      const dnsError: NodeJS.ErrnoException = {
        name: 'Error',
        message: 'getaddrinfo EAI_AGAIN api.football-data.org',
        code: 'EAI_AGAIN',
        errno: -3001,
        syscall: 'getaddrinfo',
      }
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => {
        throw new TypeError('fetch failed', { cause: dnsError })
      })

      await assert.rejects(api.getTeam(1), (error: unknown) => {
        assert.ok(error instanceof ApplicationError)
        assert.equal(error.code, ErrorCode.NETWORK_UNREACHABLE)
        return true
      })
      assert.equal(spinner.error, 1)
    })

    it('should rethrow other errors unchanged', async () => {
      const customError = new ApplicationError(ErrorCode.API_RESPONSE_429)
      spyOn(cache, 'cachedApiCall').mockImplementation(async () => {
        throw customError
      })

      await assert.rejects(api.getStandings('PL'), (error: unknown) => error === customError)
      assert.equal(spinner.error, 1)
    })
  })
})
