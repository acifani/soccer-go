import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { leagueCodes } from '../constants/leagues'
import { renderTitle } from './title'

const A = ['  █████╗ ', ' ██╔══██╗', ' ███████║', ' ██╔══██║', ' ██║  ██║', ' ╚═╝  ╚═╝']

describe('renderTitle', () => {
  it('draws letters side by side', () => {
    assert.equal(renderTitle('Aa'), A.map((row) => row + row).join('\n'))
  })

  it('draws accented letters without the accent', () => {
    assert.equal(renderTitle('Atlético'), renderTitle('Atletico'))
  })

  it('starts a new line when the next letter does not fit the terminal', () => {
    assert.equal(renderTitle('AA', 17), `${A.join('\n')}\n\n${A.join('\n')}`)
  })

  it('skips characters that the font lacks', () => {
    assert.equal(renderTitle('Bodø/Glimt'), renderTitle('Bod/Glimt'))
  })

  it('has every character of every league name', () => {
    for (const { name } of leagueCodes) {
      for (const character of name) assert.notEqual(renderTitle(character), renderTitle(''), name)
    }
  })
})
