import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock, spyOn, type Mock } from 'bun:test'
import * as api from '../api'
import * as leagues from '../constants/leagues'
import { Stage, Status } from '../models/Fixture'
import type { IFixtureJson } from '../models'
import { FixturesTableBuilder } from '../tableBuilders'
import * as title from '../utils/title'
import { printMatchday } from './fixtures'

describe('printMatchday', () => {
  let consoleLog: Mock<typeof console.log>
  let fixtureBuilder: Mock<FixturesTableBuilder['buildTable']>
  let getLeagueByCode: Mock<typeof leagues.getLeagueByCode>
  let printTitle: Mock<typeof title.printTitle>
  let leagueName: string
  let leagueCode: string
  let fixtures: IFixtureJson[]

  beforeEach(() => {
    leagueName = 'Premier League'
    leagueCode = 'PL'
    fixtures = [
      {
        id: 1,
        status: Status.Finished,
        homeTeam: { id: 1, name: 'Team A' },
        awayTeam: { id: 2, name: 'Team B' },
        utcDate: new Date(),
        matchday: 1,
        stage: Stage.RegularSeason,
        venue: null,
        referees: [],
        score: {
          winner: null,
          duration: 'REGULAR',
          fullTime: { home: 2, away: 1 },
          halfTime: { home: 1, away: 0 },
        },
      },
    ]

    consoleLog = spyOn(console, 'log').mockImplementation(() => {})
    printTitle = spyOn(title, 'printTitle').mockImplementation(() => {})
    getLeagueByCode = spyOn(leagues, 'getLeagueByCode').mockImplementation(() => ({
      name: leagueName,
      code: leagueCode,
      type: 'LEAGUE',
      tier: 'FREE',
    }))
    fixtureBuilder = spyOn(FixturesTableBuilder.prototype, 'buildTable').mockImplementation(() => {
      const table = new FixturesTableBuilder().buildTableHeader()
      table.toString = () => 'table output'
      return table
    })
  })

  afterEach(() => {
    mock.restore()
  })

  it('should fetch fixtures and display table', async () => {
    const getMatchday = spyOn(api, 'getMatchday').mockImplementation(async () => fixtures)

    await printMatchday('PL')

    assert.deepEqual(getLeagueByCode.mock.calls[0], ['PL'])
    assert.deepEqual(getMatchday.mock.calls[0], ['PL'])
    assert.deepEqual(printTitle.mock.calls[0], ['Premier League'])
    assert.equal(fixtureBuilder.mock.calls.length, 1)
    assert.equal(fixtureBuilder.mock.calls[0][0], fixtures)
    assert.deepEqual(consoleLog.mock.calls[0], ['table output'])
  })

  it('should call API with league code from getLeagueByCode', async () => {
    leagueCode = 'PD'
    spyOn(api, 'getMatchday').mockImplementation(async () => [])

    await printMatchday('PD')

    assert.deepEqual(getLeagueByCode.mock.calls[0], ['PD'])
  })

  it('should display league name as a title', async () => {
    leagueName = 'La Liga'
    leagueCode = 'PD'
    spyOn(api, 'getMatchday').mockImplementation(async () => [])

    await printMatchday('PD')

    assert.deepEqual(printTitle.mock.calls[0], ['La Liga'])
  })

  it('should build table and print it', async () => {
    let toStringCalls = 0
    spyOn(api, 'getMatchday').mockImplementation(async () => fixtures)
    fixtureBuilder.mockImplementation(() => {
      const table = new FixturesTableBuilder().buildTableHeader()
      table.toString = () => {
        toStringCalls++
        return 'custom table output'
      }
      return table
    })

    await printMatchday('BL1')

    assert.equal(fixtureBuilder.mock.calls.length, 1)
    assert.equal(toStringCalls, 1)
    assert.deepEqual(consoleLog.mock.calls[0], ['custom table output'])
  })
})
