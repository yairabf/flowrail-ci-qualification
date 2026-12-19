import assert from 'node:assert/strict'
import test from 'node:test'
import { sum } from './sum.mjs'

test('empty input totals zero', () => assert.equal(sum([]), 0))
test('adds signed integers', () => assert.equal(sum([5, -2, 4]), 7))
