import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { stripVTControlCharacters } from 'node:util'
import * as api from '../api'
import * as title from '../utils/title'
import { printTeam } from './team'

describe('printTeam', () => {
  for (const until of [null, '2027-06']) {
    it(`prints the coach with ${until ? 'a known' : 'no'} contract end date`, async (t) => {
      t.mock.method(api, 'getTeamId', async () => 57)
      t.mock.method(api, 'getTeam', async () => ({
        id: 57,
        name: 'Arsenal FC',
        coach: { name: 'Mikel Arteta', contract: { start: null, until } },
      }))
      t.mock.method(title, 'printTitle', () => {})
      const log = t.mock.method(console, 'log', () => {})

      await printTeam('arsenal', {}, 'PL')

      const lines = log.mock.calls.map((call) => stripVTControlCharacters(call.arguments.join(' ')))
      const expected = until ? '👤 Mikel Arteta (until 2027-06)' : '👤 Mikel Arteta'
      assert.equal(
        lines.find((line) => line.includes('Mikel Arteta')),
        expected,
      )
    })
  }
})
