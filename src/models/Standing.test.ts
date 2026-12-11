import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import Standing, { IStandingJson } from './Standing'

describe('Standing', () => {
  const baseStanding: IStandingJson = {
    position: 1,
    team: {
      id: 57,
      name: 'Arsenal FC',
      shortName: 'Arsenal',
      tla: 'ARS',
      crest: 'https://example.com/crest.png',
    },
    playedGames: 20,
    form: 'W,W,D,W,L',
    won: 15,
    draw: 3,
    lost: 2,
    points: 48,
    goalsFor: 45,
    goalsAgainst: 15,
    goalDifference: 30,
  }

  describe('constructor', () => {
    it('should construct standing with all properties mapped correctly', () => {
      const standing = new Standing(baseStanding)

      assert.equal(standing.rank, 1)
      assert.equal(standing.team, 'Arsenal FC')
      assert.equal(standing.playedGames, 20)
      assert.equal(standing.points, 48)
      assert.equal(standing.goals, 45)
      assert.equal(standing.goalsAgainst, 15)
      assert.equal(standing.goalDifference, 30)
      assert.equal(standing.wins, 15)
      assert.equal(standing.draws, 3)
      assert.equal(standing.losses, 2)
      assert.equal(standing.form, 'W,W,D,W,L')
    })

    it('should handle null form', () => {
      const standingData = { ...baseStanding, form: null }
      const standing = new Standing(standingData)

      assert.equal(standing.form, null)
    })
  })

  describe('toRow', () => {
    it('should return array with all fields in correct order', () => {
      const standing = new Standing(baseStanding)
      const row = standing.toRow()

      assert.equal(row.length, 11)
      assert.equal(row[0], 1) // rank
      assert.equal(row[1], 'Arsenal FC') // team
      assert.equal(row[2], 20) // playedGames
      assert.equal(row[3], 48) // points
      assert.equal(row[4], 15) // wins
      assert.equal(row[5], 3) // draws
      assert.equal(row[6], 2) // losses
      assert.equal(row[7], 45) // goals
      assert.equal(row[8], 15) // goalsAgainst
      assert.equal(row[9], 30) // goalDifference
      assert.equal(typeof row[10], 'string') // formatted form
    })

    it('should format form with colored indicators', () => {
      const standing = new Standing(baseStanding)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /W/)
      assert.match(formString, /D/)
      assert.match(formString, /L/)
    })

    it('should handle null form by returning empty string', () => {
      const standingData = { ...baseStanding, form: null }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      assert.equal(row[10], '')
    })

    it('should handle empty form string', () => {
      const standingData = { ...baseStanding, form: '' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      assert.equal(row[10], '')
    })
  })

  describe('form formatting', () => {
    it('should format only wins', () => {
      const standingData = { ...baseStanding, form: 'W,W,W,W,W' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /W/)
      assert.doesNotMatch(formString, /D/)
      assert.doesNotMatch(formString, /L/)
    })

    it('should format only draws', () => {
      const standingData = { ...baseStanding, form: 'D,D,D,D,D' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /D/)
      assert.doesNotMatch(formString, /W/)
      assert.doesNotMatch(formString, /L/)
    })

    it('should format only losses', () => {
      const standingData = { ...baseStanding, form: 'L,L,L,L,L' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /L/)
      assert.doesNotMatch(formString, /W/)
      assert.doesNotMatch(formString, /D/)
    })

    it('should format mixed form results', () => {
      const standingData = { ...baseStanding, form: 'W,L,D,W,W' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /W/)
      assert.match(formString, /D/)
      assert.match(formString, /L/)
    })
  })

  describe('edge cases', () => {
    it('should handle team at bottom of table', () => {
      const standingData: IStandingJson = {
        ...baseStanding,
        position: 20,
        won: 2,
        draw: 3,
        lost: 15,
        points: 9,
        goalsFor: 15,
        goalsAgainst: 45,
        goalDifference: -30,
        form: 'L,L,L,L,D',
      }
      const standing = new Standing(standingData)

      assert.equal(standing.rank, 20)
      assert.equal(standing.points, 9)
      assert.equal(standing.goalDifference, -30)
    })

    it('should handle team with zero stats', () => {
      const standingData: IStandingJson = {
        ...baseStanding,
        won: 0,
        draw: 0,
        lost: 0,
        playedGames: 0,
        points: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        form: null,
      }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      assert.equal(row[2], 0) // playedGames
      assert.equal(row[3], 0) // points
      assert.equal(row[4], 0) // wins
      assert.equal(row[5], 0) // draws
      assert.equal(row[6], 0) // losses
      assert.equal(row[10], '') // empty form
    })

    it('should handle single character in form', () => {
      const standingData = { ...baseStanding, form: 'W' }
      const standing = new Standing(standingData)
      const row = standing.toRow()

      const formString = String(row[10])
      assert.match(formString, /W/)
    })
  })
})
