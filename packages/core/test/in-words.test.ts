import { describe, expect, test } from 'vitest'
import { inWords } from '../src/in-words.ts'

// A number as it is said. In a paper that says how much, a mistake in it is worse than not having it.

const said = (language: string, unit?: string) => (value: number) => inWords(value, unit, language)

describe('in Spanish', () => {
  test.each([
    [0, 'cero'],
    [1, 'uno'],
    [16, 'dieciséis'],
    [21, 'veintiuno'],
    [22, 'veintidós'],
    [30, 'treinta'],
    [31, 'treinta y uno'],
    [99, 'noventa y nueve'],
    [100, 'cien'],
    [101, 'ciento uno'],
    [500, 'quinientos'],
    [716, 'setecientos dieciséis'],
    [999, 'novecientos noventa y nueve'],
    [1000, 'mil'],
    [1001, 'mil uno'],
    [1100, 'mil cien'],
    [2027, 'dos mil veintisiete'],
    [21_000, 'veintiún mil'],
    [31_500, 'treinta y un mil quinientos'],
    [100_000, 'cien mil'],
    [101_101, 'ciento un mil ciento uno'],
    [1_000_000, 'un millón'],
    [2_000_021, 'dos millones veintiuno'],
    [1_500_000_000, 'mil quinientos millones'],
    [-3, 'menos tres'],
    [12.5, 'doce coma cinco'],
    [0.05, 'cero coma cero cinco'],
    [1e12, undefined],
  ])('%d', (value, words) => expect(said('es')(value)).toBe(words))

  test.each([
    [1, 'un euro'],
    [0, 'cero euros'],
    [21, 'veintiún euros'],
    [900, 'novecientos euros'],
    [1234.5, 'mil doscientos treinta y cuatro euros con cincuenta céntimos'],
    [0.01, 'un céntimo'],
    [2.999, 'tres euros'],
    [41.21, 'cuarenta y un euros con veintiún céntimos'],
    [1_000_000, 'un millón de euros'],
    [1_200_000, 'un millón doscientos mil euros'],
    [-5, 'menos cinco euros'],
  ])('%d €', (value, words) => expect(said('es', '€')(value)).toBe(words))

  test('of a hundred', () => expect(said('es', '%')(21)).toBe('veintiuno por ciento'))
  test('not of what it is not known how', () => expect(said('es', 'noches')(200)).toBeUndefined())
})

test('in Catalan', () => {
  expect([0, 1, 21, 45, 100, 101, 234, 1000, 2200].map(said('ca'))).toEqual([
    'zero',
    'un',
    'vint-i-un',
    'quaranta-cinc',
    'cent',
    'cent un',
    'dos-cents trenta-quatre',
    'mil',
    'dos mil dos-cents',
  ])
  expect([1, 1234.5, 1_000_000].map(said('ca', '€'))).toEqual([
    'un euro',
    'mil dos-cents trenta-quatre euros amb cinquanta cèntims',
    'un milió d’euros',
  ])
  expect(said('ca-valencia', '%')(12)).toBe('dotze per cent')
})

test('in Galician', () => {
  expect([2, 16, 22, 35, 100, 216, 2000].map(said('gl'))).toEqual([
    'dous',
    'dezaseis',
    'vinte e dous',
    'trinta e cinco',
    'cen',
    'douscentos dezaseis',
    'dous mil',
  ])
  expect([1234.5, 2_000_000].map(said('gl', '€'))).toEqual([
    'mil douscentos trinta e catro euros con cincuenta céntimos',
    'dous millóns de euros',
  ])
})

test('in English', () => {
  expect([13, 45, 100, 101, 1005, 1234, 2_000_000].map(said('en'))).toEqual([
    'thirteen',
    'forty-five',
    'one hundred',
    'one hundred and one',
    'one thousand and five',
    'one thousand two hundred and thirty-four',
    'two million',
  ])
  expect([1, 12.01].map(said('en-GB', '€'))).toEqual(['one euro', 'twelve euros and one cent'])
})

test('in any other language, nobody has said how', () => {
  expect(said('eu')(12)).toBeUndefined()
  expect(said('fr', '€')(12)).toBeUndefined()
})
