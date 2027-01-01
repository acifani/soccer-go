import assert from 'node:assert/strict'
import { afterEach, describe, it, mock, spyOn } from 'bun:test'
import { stripVTControlCharacters } from 'node:util'
import * as api from '../api'
import * as title from '../utils/title'
import { printTeam } from './team'

describe('printTeam', () => {
  afterEach(() => {
    mock.restore()
  })

  for (const until of [null, '2027-06']) {
    it(`prints the coach with ${until ? 'a known' : 'no'} contract end date`, async () => {
      spyOn(api, 'getTeamId').mockImplementation(async () => 57)
      spyOn(api, 'getTeam').mockImplementation(async () => ({
        id: 57,
        name: 'Arsenal FC',
        shortName: 'Arsenal',
        tla: 'ARS',
        crest: '',
        venue: null,
        founded: null,
        clubColors: null,
        website: null,
        coach: {
          id: 1,
          firstName: 'Mikel',
          lastName: 'Arteta',
          name: 'Mikel Arteta',
          dateOfBirth: '1982-03-26',
          nationality: 'Spanish',
          contract: { start: null, until },
        },
        runningCompetitions: [],
        squad: [],
      }))
      spyOn(title, 'printTitle').mockImplementation(() => {})
      const log = spyOn(console, 'log').mockImplementation(() => {})

      await printTeam('arsenal', {}, 'PL')

      const lines = log.mock.calls.map((call) => stripVTControlCharacters(call.join(' ')))
      const expected = until ? '👤 Mikel Arteta (until 2027-06)' : '👤 Mikel Arteta'
      assert.equal(
        lines.find((line) => line.includes('Mikel Arteta')),
        expected,
      )
    })
  }
})
