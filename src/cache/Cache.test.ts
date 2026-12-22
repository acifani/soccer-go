import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, describe, it } from 'bun:test'
import Cache from './Cache'

const filePath = fs.mkdtempSync(path.join(os.tmpdir(), 'soccer-go-cache-'))

afterAll(() => {
  fs.rmSync(filePath, { recursive: true, force: true })
})

describe('Cache', () => {
  describe('constructor', () => {
    it('should create file if it does not exist', () => {
      const cache = new Cache(filePath)

      assert.equal(cache.has('a'), false)
    })

    it('should read existing file if it exists', () => {
      const data = { a: 'b' }
      const key = 'key'
      const cache1 = new Cache(filePath)
      cache1.add(key, data)
      cache1.persist()

      const cache2 = new Cache(filePath)
      const output = cache2.has(key)

      assert.equal(output, true)
    })
  })

  describe('get', () => {
    it('should return undefined when item does not exist', () => {
      const cache = new Cache(filePath)

      const output = cache.get('i_do_not_exist')

      assert.equal(output, undefined)
    })

    it('should return the item when item does exist', () => {
      const data = { a: 'b' }
      const key = 'key'
      const cache = new Cache(filePath)
      cache.add(key, data)

      const output = cache.get(key)

      assert.ok(output)
      assert.equal(output && output.data, data)
    })
  })

  describe('has', () => {
    it('should return false when item does not exist', () => {
      const cache = new Cache(filePath)

      const output = cache.has('i_do_not_exist')

      assert.equal(output, false)
    })

    it('should return true when item does exist', () => {
      const data = { a: 'b' }
      const key = 'key'
      const cache = new Cache(filePath)
      cache.add(key, data)

      const output = cache.has(key)

      assert.equal(output, true)
    })
  })

  describe('add', () => {
    it('should add the item to the collection', () => {
      const data = { a: 'b' }
      const key = 'key'
      const cache = new Cache(filePath)

      const output = cache.add(key, data)

      assert.equal(output.has(key), true)
    })
  })

  describe('remove', () => {
    it('should remove the item from the collection', () => {
      const data = { a: 'b' }
      const key = 'key'
      const cache = new Cache(filePath)
      cache.add(key, data)

      const output = cache.remove(key)

      assert.equal(output, true)
      assert.equal(cache.has(key), false)
    })
  })
})
