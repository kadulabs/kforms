import { expect, test } from 'vitest'
import { createLimit, everyLimit, networkOf } from '../src/limits.ts'

test('each one has its own count, and it starts again when the time ends', () => {
  let now = 1_000_000
  const limit = createLimit(2, 60, () => now)
  expect([limit('a'), limit('a'), limit('b')]).toEqual([undefined, undefined, undefined])
  now += 20_000
  expect([limit('a'), limit('b')]).toEqual([40, undefined])
  now += 39_999
  expect(limit('a')).toBe(1)
  now += 1
  expect(limit('a')).toBeUndefined()
})

test('to ask whether there is any left does not count', () => {
  const limit = createLimit(2, 60)
  expect([limit('a', 0), limit('a'), limit('a', 0), limit('a')]).toEqual(Array(4).fill(undefined))
  expect(limit('a', 0)).toBe(60)
})

test('of several, the first one that ends says how long to wait', () => {
  const limit = everyLimit(createLimit(3, 60), createLimit(5, 600))
  expect([limit('a', 3), limit('a'), limit('b', 4)]).toEqual([undefined, 60, 60])
  const other = everyLimit(createLimit(9, 60), createLimit(5, 600))
  expect([other('a', 5), other('a')]).toEqual([undefined, 600])
})

test.each([
  ['192.0.2.7', '192.0.2.7'],
  ['::ffff:192.0.2.7', '192.0.2.7'],
  ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ['2001:db8:1:2:3:4:5:7', '2001:db8:1:2'],
  ['2001:db8::7', '2001:db8:0:0'],
  ['2001:db8:1::7', '2001:db8:1:0'],
])('the network of %s is %s', (address, network) => {
  expect(networkOf(address)).toBe(network)
})
