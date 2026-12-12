import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import Team, { ITeamJson, ICoach } from './Team'

describe('Team', () => {
  const baseCoach: ICoach = {
    id: 179744,
    firstName: '',
    lastName: 'Mikel Arteta',
    name: 'Mikel Arteta',
    dateOfBirth: '1982-03-26',
    nationality: 'Spain',
    contract: {
      start: '2019-12',
      until: '2027-06',
    },
  }

  const baseTeam: ITeamJson = {
    id: 57,
    name: 'Arsenal FC',
    shortName: 'Arsenal',
    tla: 'ARS',
    crest: 'https://crests.football-data.org/57.png',
    venue: 'Emirates Stadium',
    founded: 1886,
    clubColors: 'Red / White',
    website: 'http://www.arsenal.com',
    coach: baseCoach,
    runningCompetitions: [
      {
        id: 2021,
        name: 'Premier League',
        code: 'PL',
        type: 'LEAGUE',
        emblem: 'https://crests.football-data.org/PL.png',
      },
      {
        id: 2001,
        name: 'UEFA Champions League',
        code: 'CL',
        type: 'CUP',
        emblem: 'https://crests.football-data.org/CL.png',
      },
    ],
    squad: [
      {
        id: 3189,
        name: 'Kepa Arrizabalaga',
        position: 'Goalkeeper',
        dateOfBirth: '1994-10-03',
        nationality: 'Spain',
      },
    ],
  }

  describe('constructor', () => {
    it('should construct team with all properties mapped correctly', () => {
      const team = new Team(baseTeam)

      assert.equal(team.id, 57)
      assert.equal(team.name, 'Arsenal FC')
      assert.equal(team.code, 'ARS')
      assert.equal(team.shortName, 'Arsenal')
      assert.equal(team.venue, 'Emirates Stadium')
      assert.equal(team.founded, 1886)
      assert.equal(team.clubColors, 'Red / White')
      assert.equal(team.website, 'http://www.arsenal.com')
      assert.deepEqual(team.coach, baseCoach)
      assert.equal(team.runningCompetitions.length, 2)
      assert.equal(team.squad.length, 1)
    })

    it('should generate correct API links', () => {
      const team = new Team(baseTeam)

      assert.equal(team.links.self, 'https://api.football-data.org/v4/teams/57')
      assert.equal(team.links.matches, 'https://api.football-data.org/v4/teams/57/matches')
      assert.equal(team.links.players, 'https://api.football-data.org/v4/teams/57/players')
    })

    it('should handle null venue gracefully', () => {
      const teamData = { ...baseTeam, venue: null }
      const team = new Team(teamData)

      assert.equal(team.venue, null)
    })

    it('should handle null founded year gracefully', () => {
      const teamData = { ...baseTeam, founded: null }
      const team = new Team(teamData)

      assert.equal(team.founded, null)
    })

    it('should handle null clubColors gracefully', () => {
      const teamData = { ...baseTeam, clubColors: null }
      const team = new Team(teamData)

      assert.equal(team.clubColors, null)
    })

    it('should handle null website gracefully', () => {
      const teamData = { ...baseTeam, website: null }
      const team = new Team(teamData)

      assert.equal(team.website, null)
    })

    it('should handle null coach gracefully', () => {
      const teamData = { ...baseTeam, coach: null }
      const team = new Team(teamData)

      assert.equal(team.coach, null)
    })

    it('should handle all null metadata fields', () => {
      const teamData = {
        ...baseTeam,
        venue: null,
        founded: null,
        clubColors: null,
        website: null,
        coach: null,
      }
      const team = new Team(teamData)

      assert.equal(team.venue, null)
      assert.equal(team.founded, null)
      assert.equal(team.clubColors, null)
      assert.equal(team.website, null)
      assert.equal(team.coach, null)
    })

    it('should handle empty squad array', () => {
      const teamData = { ...baseTeam, squad: [] }
      const team = new Team(teamData)

      assert.deepEqual(team.squad, [])
      assert.equal(team.squad.length, 0)
    })

    it('should preserve squad data', () => {
      const team = new Team(baseTeam)

      assert.equal(team.squad[0].name, 'Kepa Arrizabalaga')
      assert.equal(team.squad[0].position, 'Goalkeeper')
      assert.equal(team.squad[0].nationality, 'Spain')
    })

    it('should handle empty runningCompetitions array', () => {
      const teamData = { ...baseTeam, runningCompetitions: [] }
      const team = new Team(teamData)

      assert.deepEqual(team.runningCompetitions, [])
      assert.equal(team.runningCompetitions.length, 0)
    })

    it('should preserve runningCompetitions data', () => {
      const team = new Team(baseTeam)

      assert.equal(team.runningCompetitions[0].name, 'Premier League')
      assert.equal(team.runningCompetitions[0].code, 'PL')
      assert.equal(team.runningCompetitions[1].name, 'UEFA Champions League')
      assert.equal(team.runningCompetitions[1].code, 'CL')
    })
  })
})
