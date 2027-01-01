import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import * as api from '../api'
import * as leagues from '../constants/leagues'
import { FixturesTableBuilder } from '../tableBuilders'
import * as title from '../utils/title'
import { printMatchday } from './fixtures'

describe('printMatchday', () => {
  let consoleLog: ReturnType<typeof mock.method>
  let fixtureBuilder: ReturnType<typeof mock.method>
  let getLeagueByCode: ReturnType<typeof mock.method>
  let printTitle: ReturnType<typeof mock.method>
  let leagueName: string
  let leagueCode: string
  let fixtures: unknown[]

  beforeEach(() => {
    leagueName = 'Premier League'
    leagueCode = 'PL'
    fixtures = [
      {
        id: 1,
        status: 'FINISHED',
        homeTeam: { id: 1, name: 'Team A' },
        awayTeam: { id: 2, name: 'Team B' },
        utcDate: new Date(),
        matchday: 1,
        stage: 'REGULAR_SEASON',
        referees: [],
        score: {
          winner: null,
          duration: 'REGULAR',
          fullTime: { home: 2, away: 1 },
          halfTime: { home: 1, away: 0 },
        },
      },
    ]

    consoleLog = mock.method(console, 'log', () => {})
    printTitle = mock.method(title, 'printTitle', () => {})
    getLeagueByCode = mock.method(leagues, 'getLeagueByCode', () => ({
      name: leagueName,
      code: leagueCode,
      type: 'LEAGUE',
    }))
    fixtureBuilder = mock.method(FixturesTableBuilder.prototype, 'buildTable', () => ({
      toString: () => 'table output',
    }))
  })

  afterEach(() => {
    mock.restoreAll()
  })

  it('should fetch fixtures and display table', async () => {
    const getMatchday = mock.method(api, 'getMatchday', async () => fixtures)

    await printMatchday('PL')

    assert.deepEqual(getLeagueByCode.mock.calls[0].arguments, ['PL'])
    assert.deepEqual(getMatchday.mock.calls[0].arguments, ['PL'])
    assert.deepEqual(printTitle.mock.calls[0].arguments, ['Premier League'])
    assert.equal(fixtureBuilder.mock.callCount(), 1)
    assert.equal(fixtureBuilder.mock.calls[0].arguments[0], fixtures)
    assert.deepEqual(consoleLog.mock.calls[0].arguments, ['table output'])
  })

  it('should call API with league code from getLeagueByCode', async () => {
    leagueCode = 'PD'
    mock.method(api, 'getMatchday', async () => [])

    await printMatchday('PD')

    assert.deepEqual(getLeagueByCode.mock.calls[0].arguments, ['PD'])
  })

  it('should display league name as a title', async () => {
    leagueName = 'La Liga'
    leagueCode = 'PD'
    mock.method(api, 'getMatchday', async () => [])

    await printMatchday('PD')

    assert.deepEqual(printTitle.mock.calls[0].arguments, ['La Liga'])
  })

  it('should build table and print it', async () => {
    let toStringCalls = 0
    mock.method(api, 'getMatchday', async () => fixtures)
    fixtureBuilder.mock.mockImplementation(() => ({
      toString: () => {
        toStringCalls++
        return 'custom table output'
      },
    }))

    await printMatchday('BL1')

    assert.equal(fixtureBuilder.mock.callCount(), 1)
    assert.equal(toStringCalls, 1)
    assert.deepEqual(consoleLog.mock.calls[0].arguments, ['custom table output'])
  })
})
