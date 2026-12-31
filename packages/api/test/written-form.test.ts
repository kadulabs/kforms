import { expect, test } from 'vitest'
import * as api from '../src/index.ts'

// To write one with its schema, the server prepares all the types of question the first time: it takes a second.
test('no answer of the server goes over a form again', () => {
  const thatDo = Object.entries(api).filter(([, schema]) => JSON.stringify(schema)?.includes('"answerKey"'))
  expect(thatDo.map(([name]) => name)).toEqual([])
})
