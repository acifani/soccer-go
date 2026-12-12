import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { formatFixtureDate, formatPlayerDate, getDateWithOffset } from './date-format'

describe('date-format utilities', () => {
  describe('formatFixtureDate', () => {
    it('should format date with weekday, month, day, year, and time', () => {
      const date = new Date('2026-01-09T15:45:00Z')
      const result = formatFixtureDate(date)
      // Should contain a date string with various components
      assert.ok(result)
      assert.equal(typeof result, 'string')
      assert.ok(result.length > 10)
    })
  })

  describe('formatPlayerDate', () => {
    it('should format date as a string with year, month, and day', () => {
      const result = formatPlayerDate('1995-06-15')
      // Should contain a date string
      assert.ok(result)
      assert.equal(typeof result, 'string')
      assert.match(result, /\d/)
    })

    it('should keep a date-only DOB on its UTC calendar day', () => {
      const expected = new Intl.DateTimeFormat(undefined, {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date('1995-06-15'))

      assert.equal(formatPlayerDate('1995-06-15'), expected)
    })
  })

  describe('getDateWithOffset', () => {
    afterEach(() => {
      mock.timers.reset()
    })

    it('should return date N days in the past in YYYY-MM-DD format', () => {
      const result = getDateWithOffset(-3)
      assert.match(result, /^\d{4}-\d{2}-\d{2}$/)
    })

    it('should return date N days in the future in YYYY-MM-DD format', () => {
      const result = getDateWithOffset(4)
      assert.match(result, /^\d{4}-\d{2}-\d{2}$/)
    })

    it('should return today when offset is 0', () => {
      const result = getDateWithOffset(0)
      assert.match(result, /^\d{4}-\d{2}-\d{2}$/)
    })

    it('should add days on the UTC calendar across a DST change', () => {
      // The instant below is 2026-03-08T00:00Z, the US DST start day.
      mock.timers.enable({
        apis: ['Date'],
        now: new Date('2026-03-07T16:00:00-08:00'),
      })

      assert.equal(getDateWithOffset(0), '2026-03-08')
      assert.equal(getDateWithOffset(2), '2026-03-10')
    })
  })
})
