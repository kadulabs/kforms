import { describe, expect, test } from 'vitest'
import { countRoom, withRoomApart } from '../src/edit/room.ts'

// Where there is still something to put in a letter.

describe('what is left to put', () => {
  test.each([
    ['D./Dña. ____, con [cargo]', ['D./Dña. ', '____', ', con ', '[cargo]'], 2],
    ['a __ de ________ de 20__.', ['a ', '__ de ________ de 20__', '.'], 1],
    ['desde __/__/____ hasta __-__-20__', ['desde ', '__/__/____', ' hasta ', '__-__-20__'], 2],
    ['__ de ____ del 2027', ['__ de ____ del 2027'], 1],
    // What is not room: a sign, and a note.
    ['un __ solo, [1] y [*]', ['un __ solo, [1] y [*]'], 0],
    ['', [], 0],
  ])('«%s»', (text, pieces, count) => {
    expect(withRoomApart(text)).toEqual(pieces)
    expect(countRoom(text)).toBe(count)
  })
})
