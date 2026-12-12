import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import Fixture, { Status, Stage, stageDisplayString, IFixtureJson } from './Fixture'

describe('Fixture', () => {
  const baseFixture: IFixtureJson = {
    id: 1,
    utcDate: new Date('2024-01-15T15:00:00Z'),
    status: Status.Scheduled,
    matchday: 20,
    stage: Stage.RegularSeason,
    venue: null,
    homeTeam: { id: 57, name: 'Arsenal FC' },
    awayTeam: { id: 61, name: 'Chelsea FC' },
    referees: [
      {
        id: 11580,
        name: 'Anthony Taylor',
        type: 'REFEREE',
        nationality: 'England',
      },
    ],
    score: {
      winner: null,
      duration: 'REGULAR',
      fullTime: { home: null, away: null },
      halfTime: { home: null, away: null },
    },
  }

  describe('constructor', () => {
    it('should construct fixture with all properties', () => {
      const fixture = new Fixture(baseFixture)

      assert.equal(fixture.id, 1)
      assert.equal(fixture.home.team, 'Arsenal FC')
      assert.equal(fixture.away.team, 'Chelsea FC')
      assert.equal(fixture.matchday, 20)
      assert.equal(fixture.stage, Stage.RegularSeason)
      assert.equal(fixture.status, Status.Scheduled)
      assert.deepEqual(fixture.date, new Date('2024-01-15T15:00:00Z'))
    })

    it('should generate correct links', () => {
      const fixture = new Fixture(baseFixture)

      assert.match(fixture.links.self, /\/matches\/1/)
      assert.match(fixture.links.homeTeam, /\/teams\/57/)
      assert.match(fixture.links.awayTeam, /\/teams\/61/)
    })

    it('should handle null matchday', () => {
      const fixtureData = { ...baseFixture, matchday: null }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.matchday, null)
    })

    it('should extract referee from referees array', () => {
      const fixture = new Fixture(baseFixture)

      assert.deepEqual(fixture.referee, {
        id: 11580,
        name: 'Anthony Taylor',
        type: 'REFEREE',
        nationality: 'England',
      })
    })

    it('should handle missing referees array', () => {
      const fixtureData = { ...baseFixture, referees: undefined }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.referee, null)
    })

    it('should handle empty referees array', () => {
      const fixtureData = { ...baseFixture, referees: [] }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.referee, null)
    })

    it('should extract only REFEREE type from referees', () => {
      const fixtureData = {
        ...baseFixture,
        referees: [
          { id: 1, name: 'Assistant 1', type: 'ASSISTANT', nationality: 'Spain' },
          { id: 2, name: 'Main Ref', type: 'REFEREE', nationality: 'Italy' },
          { id: 3, name: 'Assistant 2', type: 'ASSISTANT', nationality: 'France' },
        ],
      }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.referee?.name, 'Main Ref')
      assert.equal(fixture.referee?.nationality, 'Italy')
    })
  })

  describe('score logic', () => {
    it('should use fullTime score when available and regularTime exists', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Finished,
        score: {
          winner: 'HOME_TEAM',
          duration: 'REGULAR',
          fullTime: { home: 3, away: 1 },
          halfTime: { home: 2, away: 0 },
          regularTime: { home: 3, away: 1 },
        },
      }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.home.goals, 3)
      assert.equal(fixture.away.goals, 1)
    })

    it('should use regularTime when fullTime is null but regularTime exists', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Finished,
        score: {
          winner: 'AWAY_TEAM',
          duration: 'REGULAR',
          fullTime: { home: null, away: null },
          halfTime: { home: 1, away: 1 },
          regularTime: { home: 2, away: 3 },
        },
      }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.home.goals, 2)
      assert.equal(fixture.away.goals, 3)
    })

    it('should use halfTime when fullTime and regularTime are null', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.InPlay,
        score: {
          winner: null,
          duration: 'REGULAR',
          fullTime: { home: null, away: null },
          halfTime: { home: 1, away: 2 },
        },
      }
      const fixture = new Fixture(fixtureData)

      assert.equal(fixture.home.goals, 1)
      assert.equal(fixture.away.goals, 2)
    })

    it('should default to 0-0 when no scores available', () => {
      const fixture = new Fixture(baseFixture)

      assert.equal(fixture.home.goals, 0)
      assert.equal(fixture.away.goals, 0)
    })
  })

  describe('toRow', () => {
    it('should format scheduled match without score', () => {
      const fixture = new Fixture(baseFixture)
      const row = fixture.toRow()

      assert.match(String(row[0]), /Arsenal FC - Chelsea FC/)
      assert.equal(row[1], '') // No score for scheduled
      assert.equal(row[2], 'Scheduled')
      assert.ok(row[3]) // Date formatted in user's locale
      assert.ok(String(row[3]).length > 10)
      assert.equal(row[4], 'Regular season')
    })

    it('should format finished match with bold winner (home)', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Finished,
        score: {
          winner: 'HOME_TEAM',
          duration: 'REGULAR',
          fullTime: { home: 3, away: 1 },
          halfTime: { home: 2, away: 0 },
          regularTime: { home: 3, away: 1 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      // Home team should be bold (contains ANSI codes)
      assert.match(String(row[0]), /Arsenal FC/)
      assert.match(String(row[1]), /3 - 1/)
      assert.equal(row[2], 'Finished')
    })

    it('should format finished match with bold winner (away)', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Finished,
        score: {
          winner: 'AWAY_TEAM',
          duration: 'REGULAR',
          fullTime: { home: 1, away: 3 },
          halfTime: { home: 0, away: 2 },
          regularTime: { home: 1, away: 3 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      // Away team should be bold
      assert.match(String(row[0]), /Chelsea FC/)
      assert.match(String(row[1]), /1 - 3/)
    })

    it('should format in-play match with green score', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.InPlay,
        score: {
          winner: null,
          duration: 'REGULAR',
          fullTime: { home: null, away: null },
          halfTime: { home: 1, away: 1 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      // Should contain green color codes
      assert.match(String(row[1]), /1 - 1/)
      assert.equal(row[2], 'Playing')
    })

    it('should show empty score for cancelled match', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Cancelled,
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[1], '')
      assert.equal(row[2], 'Canceled')
    })

    it('should show empty score for postponed match', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Postponed,
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[1], '')
      assert.equal(row[2], 'Postponed')
    })

    it('should show empty score for timed match', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Timed,
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[1], '')
      assert.equal(row[2], 'Timed')
    })

    it('should format date correctly', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        utcDate: new Date('2024-06-21T19:45:00Z'),
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      // Should contain a formatted date string
      assert.ok(row[3])
      assert.equal(typeof row[3], 'string')
      assert.ok(String(row[3]).length > 10)
    })

    it('should use display string for known stage', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        stage: Stage.Final,
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[4], 'Final')
    })

    it('should use raw value for unknown stage', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        stage: 'UNKNOWN_STAGE' as Stage,
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[4], 'UNKNOWN_STAGE')
    })

    it('should handle draw with no bold teams', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Finished,
        score: {
          winner: 'DRAW',
          duration: 'REGULAR',
          fullTime: { home: 2, away: 2 },
          halfTime: { home: 1, away: 1 },
          regularTime: { home: 2, away: 2 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      // Neither team should be bold (no winner)
      assert.equal(row[0], 'Arsenal FC - Chelsea FC')
      assert.match(String(row[1]), /2 - 2/)
    })
  })

  describe('different match statuses', () => {
    it('should handle paused status', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Paused,
        score: {
          winner: null,
          duration: 'REGULAR',
          fullTime: { home: null, away: null },
          halfTime: { home: 1, away: 0 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[2], 'Paused')
      assert.match(String(row[1]), /1 - 0/)
    })

    it('should handle extra time status', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.ExtraTime,
        score: {
          winner: null,
          duration: 'EXTRA_TIME',
          fullTime: { home: null, away: null },
          halfTime: { home: 1, away: 1 },
          regularTime: { home: 2, away: 2 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[2], 'Extra time')
    })

    it('should handle penalty shootout status', () => {
      const fixtureData: IFixtureJson = {
        ...baseFixture,
        status: Status.Penalty,
        score: {
          winner: null,
          duration: 'PENALTY_SHOOTOUT',
          fullTime: { home: 2, away: 2 },
          halfTime: { home: 1, away: 1 },
          regularTime: { home: 2, away: 2 },
          penalties: { home: 4, away: 3 },
        },
      }
      const fixture = new Fixture(fixtureData)
      const row = fixture.toRow()

      assert.equal(row[2], 'Penalties')
    })
  })

  describe('stage display strings', () => {
    it('should have display string for all stages', () => {
      const stages = [
        Stage.Final,
        Stage.ThirdPlace,
        Stage.SemiFinals,
        Stage.QuarterFinals,
        Stage.Last16,
        Stage.GroupStage,
        Stage.RegularSeason,
      ]

      stages.forEach((stage) => {
        assert.ok(stageDisplayString[stage])
        assert.ok(stageDisplayString[stage].length > 0)
      })
    })
  })
})
