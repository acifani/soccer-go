import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import Scorer, { IScorerJson } from './Scorer'

describe('Scorer', () => {
  const baseScorer: IScorerJson = {
    player: {
      id: 38101,
      name: 'Erling Haaland',
      firstName: 'Erling',
      lastName: 'Haaland',
      dateOfBirth: '2000-07-21',
      nationality: 'Norway',
      section: 'Offense',
      position: 'Centre-Forward',
      shirtNumber: 9,
      lastUpdated: '2025-04-02T09:41:03Z',
    },
    team: {
      id: 65,
      name: 'Manchester City FC',
      shortName: 'Man City',
      tla: 'MCI',
      crest: 'https://crests.football-data.org/65.png',
      address: 'SportCity Manchester M11 3FF',
      website: 'https://www.mancity.com',
      founded: 1880,
      clubColors: 'Sky Blue / White',
      venue: 'Etihad Stadium',
      lastUpdated: '2022-02-10T19:48:37Z',
    },
    playedMatches: 21,
    goals: 20,
    assists: 4,
    penalties: 2,
  }

  describe('constructor', () => {
    it('should construct scorer with all properties mapped correctly', () => {
      const scorer = new Scorer(baseScorer)

      assert.equal(scorer.playerName, 'Erling Haaland')
      assert.equal(scorer.teamName, 'Man City')
      assert.equal(scorer.goals, 20)
      assert.equal(scorer.assists, 4)
      assert.equal(scorer.penalties, 2)
      assert.equal(scorer.playedMatches, 21)
    })

    it('should use team full name when shortName is not available', () => {
      const scorerData = {
        ...baseScorer,
        team: { ...baseScorer.team, shortName: '' },
      }
      const scorer = new Scorer(scorerData)

      assert.equal(scorer.teamName, 'Manchester City FC')
    })

    it('should handle null assists gracefully', () => {
      const scorerData = { ...baseScorer, assists: null }
      const scorer = new Scorer(scorerData)

      assert.equal(scorer.assists, null)
    })

    it('should handle null penalties gracefully', () => {
      const scorerData = { ...baseScorer, penalties: null }
      const scorer = new Scorer(scorerData)

      assert.equal(scorer.penalties, null)
    })

    it('should handle both assists and penalties as null', () => {
      const scorerData = { ...baseScorer, assists: null, penalties: null }
      const scorer = new Scorer(scorerData)

      assert.equal(scorer.assists, null)
      assert.equal(scorer.penalties, null)
    })
  })

  describe('toRow', () => {
    it('should return array with all fields in correct order', () => {
      const scorer = new Scorer(baseScorer)
      const row = scorer.toRow(0)

      assert.equal(row.length, 7)
      assert.equal(row[0], 1) // rank
      assert.equal(row[1], 'Erling Haaland') // playerName
      assert.equal(row[2], 'Man City') // teamName
      assert.equal(row[3], 20) // goals
      assert.equal(row[4], 4) // assists
      assert.equal(row[5], 2) // penalties
      assert.equal(row[6], 21) // playedMatches
    })

    it('should return 0 for null assists in toRow', () => {
      const scorerData = { ...baseScorer, assists: null }
      const scorer = new Scorer(scorerData)
      const row = scorer.toRow(0)

      assert.equal(row[4], 0) // assists should be 0
    })

    it('should return 0 for null penalties in toRow', () => {
      const scorerData = { ...baseScorer, penalties: null }
      const scorer = new Scorer(scorerData)
      const row = scorer.toRow(0)

      assert.equal(row[5], 0) // penalties should be 0
    })

    it('should handle both null values correctly in toRow', () => {
      const scorerData = { ...baseScorer, assists: null, penalties: null }
      const scorer = new Scorer(scorerData)
      const row = scorer.toRow(0)

      assert.equal(row[4], 0) // assists should be 0
      assert.equal(row[5], 0) // penalties should be 0
    })
  })
})
