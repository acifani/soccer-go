import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import Player, { IPlayerJson } from './Player'

describe('Player', () => {
  const basePlayer: IPlayerJson = {
    id: 1,
    name: 'Bukayo Saka',
    position: 'Right Winger',
    dateOfBirth: '2001-09-05',
    nationality: 'England',
  }

  describe('constructor', () => {
    it('should construct player with all properties', () => {
      const player = new Player(basePlayer)

      assert.equal(player.name, 'Bukayo Saka')
      assert.equal(player.position, 'Right Winger')
      assert.equal(player.dateOfBirth, '2001-09-05')
      assert.equal(player.nationality, 'England')
    })
  })

  describe('toRow', () => {
    it('should return array with all fields in correct order', () => {
      const player = new Player(basePlayer)
      const row = player.toRow()

      assert.equal(row.length, 4)
      assert.equal(row[0], 'Bukayo Saka')
      assert.equal(row[1], 'Right Winger')
      assert.equal(row[2], 'England')
      assert.equal(row[3], '09/05/2001')
    })

    it('should format date as MM/DD/YYYY', () => {
      const player = new Player(basePlayer)
      const row = player.toRow()

      assert.match(String(row[3]), /^\d{2}\/\d{2}\/\d{4}$/)
    })

    it('should handle different date formats', () => {
      const playerData = { ...basePlayer, dateOfBirth: '1995-12-25' }
      const player = new Player(playerData)
      const row = player.toRow()

      assert.equal(row[3], '12/25/1995')
    })

    it('should handle leap year dates', () => {
      const playerData = { ...basePlayer, dateOfBirth: '2000-02-29' }
      const player = new Player(playerData)
      const row = player.toRow()

      assert.equal(row[3], '02/29/2000')
    })
  })

  describe('different positions', () => {
    it('should handle goalkeeper position', () => {
      const playerData = { ...basePlayer, position: 'Goalkeeper', name: 'Aaron Ramsdale' }
      const player = new Player(playerData)

      assert.equal(player.position, 'Goalkeeper')
    })

    it('should handle defender position', () => {
      const playerData = { ...basePlayer, position: 'Centre-Back', name: 'William Saliba' }
      const player = new Player(playerData)

      assert.equal(player.position, 'Centre-Back')
    })

    it('should handle midfielder position', () => {
      const playerData = { ...basePlayer, position: 'Defensive Midfield', name: 'Declan Rice' }
      const player = new Player(playerData)

      assert.equal(player.position, 'Defensive Midfield')
    })

    it('should handle forward position', () => {
      const playerData = { ...basePlayer, position: 'Centre-Forward', name: 'Gabriel Jesus' }
      const player = new Player(playerData)

      assert.equal(player.position, 'Centre-Forward')
    })
  })

  describe('different nationalities', () => {
    it('should handle various nationalities', () => {
      const nationalities = ['Brazil', 'Spain', 'France', 'Germany', 'Argentina']

      nationalities.forEach((nationality) => {
        const playerData = { ...basePlayer, nationality }
        const player = new Player(playerData)

        assert.equal(player.nationality, nationality)
      })
    })
  })
})
