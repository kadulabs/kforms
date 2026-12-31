import { describe, expect, test } from 'vitest'
import { answerLines, cellsOf, checkAnswer, type Question } from '../src/index.ts'

const base = { id: 'q', label: 'Pregunta' }
const phone: Question = { ...base, type: 'phone' }
const web: Question = { ...base, type: 'web' }
const identity: Question = { ...base, type: 'identity' }
const withPassport: Question = { ...identity, passport: true }
const postcode: Question = { ...base, type: 'postcode' }
const iban: Question = { ...base, type: 'iban' }

test.each<[Question, string, string]>([
  [phone, '600 123 456', '600123456'],
  [phone, ' 912-34.56 78 ', '912345678'],
  [phone, '+34 600123456', '+34600123456'],
  [phone, '(0034) 600 123 456', '+34600123456'],
  [phone, '+351 912 345 678', '+351912345678'],
  [web, 'www.example.org', 'https://www.example.org'],
  [web, ' example.org/taller?dia=2#mapa ', 'https://example.org/taller?dia=2#mapa'],
  [web, 'http://example.org:8080', 'http://example.org:8080'],
  [web, 'HTTPS://example.org', 'HTTPS://example.org'],
  [web, 'https://peñíscola.example.org/año', 'https://peñíscola.example.org/año'],
  [identity, '12345678Z', '12345678Z'],
  [identity, '12.345.678-z', '12345678Z'],
  [identity, '1234567 l', '01234567L'],
  [identity, 'x-1234567-l', 'X1234567L'],
  [identity, 'Y1234567X', 'Y1234567X'],
  [identity, 'Z1234567R', 'Z1234567R'],
  [withPassport, '12345678z', '12345678Z'],
  [withPassport, 'aaa 123456', 'AAA123456'],
  [withPassport, '123456789', '123456789'],
  [postcode, '47001', '47001'],
  [postcode, ' 01 001 ', '01001'],
  [iban, 'ES91 2100 0418 4502 0005 1332', 'ES9121000418450200051332'],
  [iban, 'gb82-west-1234-5698-7654-32', 'GB82WEST12345698765432'],
])('%o accepts «%s»', (question, written, answer) => {
  expect(checkAnswer(question, written)).toEqual({ answer })
  // What is kept can be sent again, to change another answer.
  expect(checkAnswer(question, answer)).toEqual({ answer })
})

test.each<[Question, string, string]>([
  [phone, '600 123', 'not-a-phone'],
  [phone, '112', 'not-a-phone'],
  [phone, '+34 600 123 4567', 'not-a-phone'],
  [phone, 'no tengo', 'not-a-phone'],
  [phone, '+', 'not-a-phone'],
  [web, 'mi página', 'not-a-web'],
  [web, 'example', 'not-a-web'],
  [web, 'ana@example.org', 'not-a-web'],
  [web, 'mailto:ana@example.org', 'not-a-web'],
  [web, 'ftp://example.org', 'not-a-web'],
  [web, 'javascript:alert(1)', 'not-a-web'],
  [web, 'https://127.0.0.1/', 'not-a-web'],
  [web, `example.org/${'a'.repeat(2000)}`, 'not-a-web'],
  [identity, '12345678', 'not-an-identity'],
  [identity, '12345678A', 'wrong-letter'],
  [identity, 'X1234567Z', 'wrong-letter'],
  [identity, 'AAA123456', 'not-an-identity'],
  [withPassport, '12345678A', 'wrong-letter'],
  [withPassport, 'AB12', 'not-a-passport'],
  [withPassport, 'pasaporte', 'not-a-passport'],
  [postcode, '4700', 'not-a-postcode'],
  [postcode, '53001', 'not-a-postcode'],
  [postcode, '00123', 'not-a-postcode'],
  [iban, 'ES91 2100 0418 4502 0005 1333', 'not-an-iban'],
  [iban, 'ES91 2100 0418 4502 0005', 'not-an-iban'],
  [iban, '2100 0418 4502 0005 1332', 'not-an-iban'],
])('%o does not accept «%s»', (question, written, code) => {
  expect(checkAnswer(question, written)).toEqual({ problem: { code } })
})

describe.each([phone, web, identity, postcode, iban])('%o', (question) => {
  test('is blank if nothing is written', () => {
    expect(checkAnswer(question, '   ')).toEqual({})
    expect(checkAnswer({ ...question, required: true }, ' ')).toEqual({ problem: { code: 'missing' } })
  })
  test('takes only a text', () => {
    expect(checkAnswer(question, 600123456)).toEqual({ problem: { code: 'wrong-kind' } })
  })
})

const both = (question: Question, answer: string) => [
  answerLines(question, answer),
  cellsOf(question, answer),
]
test('a person reads it in groups, and a program without spaces', () => {
  expect(both(phone, '600123456')).toEqual([['600 123 456'], ['600123456']])
  expect(both(phone, '+34600123456')).toEqual([['+34 600 123 456'], ['+34600123456']])
  expect(both(phone, '+351912345678')).toEqual([['+351912345678'], ['+351912345678']])
  expect(both(iban, 'ES9121000418450200051332')).toEqual([
    ['ES91 2100 0418 4502 0005 1332'],
    ['ES9121000418450200051332'],
  ])
})
