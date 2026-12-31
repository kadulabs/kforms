import { describe, expect, test } from 'vitest'
import {
  compareForms,
  type Form,
  linesOf,
  linkOf,
  type Mark,
  mistakeText,
  newForm,
  paragraphsOf,
  readForm,
  runsOf,
  tidyMarks,
  withNumbers,
  withoutDashes,
  writeForm,
} from '../src/index.ts'

describe('the marks of a text', () => {
  test('cut it where its look changes', () => {
    expect(
      runsOf('Hasta el lunes, sin falta', [
        { from: 9, to: 14, bold: true },
        { from: 16, to: 25, italic: true, ink: 'red' },
      ]),
    ).toEqual([
      { text: 'Hasta el ' },
      { text: 'lunes', bold: true },
      { text: ', ' },
      { text: 'sin falta', italic: true, ink: 'red' },
    ])
    expect(runsOf('Nada')).toEqual([{ text: 'Nada' }])
    expect(runsOf('')).toEqual([])
  })

  test('are put in order, and what makes no sense is left out', () => {
    const marks: Mark[] = [
      { from: 6, to: 99, bold: true },
      { from: 0, to: 4, bold: true },
      { from: 2, to: 6, bold: true },
      { from: 3, to: 5, italic: true },
      { from: 20, to: 30, italic: true },
      { from: 5, to: 5, italic: true },
      { from: 0, to: 10, bold: false },
    ]
    expect(tidyMarks('0123456789', marks)).toEqual([{ from: 0, to: 10, bold: true }])
    expect(
      tidyMarks('0123', [
        { from: 0, to: 2, size: 'large' },
        { from: 1, to: 4, link: 'https://example.org' },
      ]),
    ).toEqual([
      { from: 0, to: 2, size: 'large' },
      { from: 2, to: 4, link: 'https://example.org' },
    ])
  })

  test('a formula is one piece, and what it covers is how it is read', () => {
    const text = '¿Cuánto es 1 entre 2? Míralo en https://example.org'
    const half = { from: 11, to: 20, math: String.raw`\frac{1}{2}` }
    expect(tidyMarks(text, [{ ...half, bold: true, ownLine: false }])).toEqual([half])
    expect(tidyMarks(text, [{ from: 0, to: 7, ownLine: true, italic: true }])).toEqual([
      { from: 0, to: 7, italic: true },
    ])
    expect(runsOf(text, [{ ...half, ownLine: true }])).toEqual([
      { text: '¿Cuánto es ' },
      { text: '1 entre 2', math: half.math, ownLine: true },
      { text: '? Míralo en ' },
      { text: 'https://example.org', link: 'https://example.org' },
    ])
    // Even if they are the same one, they are two.
    const twice = [
      { from: 0, to: 1, math: 'x' },
      { from: 1, to: 2, math: 'x' },
    ]
    expect(tidyMarks('xx', twice)).toEqual(twice)
    expect(runsOf('https://example.org', [{ from: 0, to: 19, math: 'x' }])).toHaveLength(1)
    // It cannot be cut in two.
    expect(tidyMarks('uno\ndos', [{ from: 0, to: 7, math: 'x' }])).toEqual([])
  })

  test('an address that is only written is a link, without the end of its sentence', () => {
    expect(runsOf('Lee https://example.org/bases?a=1.', [{ from: 0, to: 3, bold: true }])).toEqual([
      { text: 'Lee', bold: true },
      { text: ' ' },
      { text: 'https://example.org/bases?a=1', link: 'https://example.org/bases?a=1' },
      { text: '.' },
    ])
    expect(runsOf('(http://example.org) y ftp://example.org').map(({ link }) => link)).toEqual([
      undefined,
      'http://example.org',
      undefined,
    ])
    // If it already goes to another place, it goes there.
    expect(runsOf('https://example.org', [{ from: 0, to: 19, link: 'mailto:ines@example.org' }])).toEqual([
      { text: 'https://example.org', link: 'mailto:ines@example.org' },
    ])
  })
})

describe('a long text', () => {
  test('has paragraphs and lists', () => {
    const text = 'Trae:\n- el carné\n- una foto\n\nY después:\n1. entra\n2. firma\n\n3. sal\nFin'
    expect(paragraphsOf(text, [{ from: 8, to: 16, bold: true }])).toEqual([
      { kind: 'text', first: 1, lines: [[{ text: 'Trae:' }]] },
      { kind: 'dots', first: 1, lines: [[{ text: 'el carné', bold: true }], [{ text: 'una foto' }]] },
      { kind: 'text', first: 1, lines: [[{ text: 'Y después:' }]] },
      { kind: 'numbers', first: 1, lines: [[{ text: 'entra' }], [{ text: 'firma' }]] },
      { kind: 'numbers', first: 3, lines: [[{ text: 'sal' }]] },
      { kind: 'text', first: 1, lines: [[{ text: 'Fin' }]] },
    ])
  })

  test('its lines stay together, and a mark can go over several', () => {
    const text = 'Uno\nDos\n\n- Tres'
    const marks: Mark[] = [{ from: 5, to: 13, italic: true }]
    expect(paragraphsOf(text, marks)).toEqual([
      { kind: 'text', first: 1, lines: [[{ text: 'Uno' }], [{ text: 'D' }, { text: 'os', italic: true }]] },
      { kind: 'dots', first: 1, lines: [[{ text: 'Tr', italic: true }, { text: 'es' }]] },
    ])
    expect(paragraphsOf('\n \n')).toEqual([])
    // With all its lines, to write it.
    expect(linesOf(text, marks).map(({ kind, runs }) => [kind, runs.length])).toEqual([
      ['text', 1],
      ['text', 2],
      ['text', 0],
      ['dots', 2],
    ])
  })

  test('a number or a dash is not always of a list', () => {
    for (const text of ['1.500 euros', '-3 grados', '2027. Buen año', '- '])
      expect(paragraphsOf(text)).toEqual([{ kind: 'text', first: 1, lines: [[{ text }]] }])
  })

  test('is read without its dashes', () => {
    expect(withoutDashes('Trae:\n- el carné\n- una foto\n1. y ven - si puedes')).toBe(
      'Trae:\nel carné\nuna foto\n1. y ven - si puedes',
    )
  })
})

const formWith = (mark?: object, label = '¿Has leído las bases?'): Form =>
  ({
    ...newForm('Beca'),
    numbered: true,
    pages: [
      {
        id: 'page',
        title: '',
        blocks: [
          {
            id: 'block',
            questions: [
              { id: 'read', type: 'yes-no', label, ...(mark && { format: { label: [mark] } }) },
              {
                id: 'which',
                type: 'choice',
                label: '¿Cuál?',
                options: [{ id: 'a', label: 'La A', ...(mark && { format: { label: [mark] } }) }],
              },
            ],
          },
        ],
      },
    ],
  }) as Form

const differentOf = (before: Form, after: Form) =>
  compareForms(before, after).changed.map(({ different }) => different)
const mistakesOf = (mark: object) => {
  const read = readForm(formWith(mark))
  return 'mistakes' in read ? read.mistakes.map(mistakeText) : []
}

describe('in a form', () => {
  const bases = { from: 15, to: 20, bold: true }

  test('it is read and written, and its number does not move it', () => {
    const form = formWith(bases)
    expect(readForm(form)).toEqual({ form })
    expect(writeForm(form)).toContain(
      '"from": 15,\n                    "to": 20,\n                    "bold": true',
    )
    const [read] = withNumbers(form).pages[0]!.blocks[0]!.questions
    expect(runsOf(read!.label, read!.format?.label)).toEqual([
      { text: '1. ¿Has leído las ' },
      { text: 'bases', bold: true },
      { text: '?' },
    ])
  })

  test('to change it is not to change the text', () => {
    expect(differentOf(formWith(), formWith(bases))).toEqual([['format'], ['options']])
    expect(differentOf(formWith(bases, '¿Y las bases?'), formWith({ ...bases, from: 7 }))[0]).toEqual([
      'label',
    ])
  })

  test('says what is wrong', () => {
    const at = 'pages[0].blocks[0].questions'
    expect(mistakesOf({ from: 0, to: 2, ink: 'pink' })[0]).toBe(
      `${at}[0].format.label[0].ink: tiene que ser uno de estos: gray, red, orange, green, blue, purple.`,
    )
    // The options are pressed to choose them.
    expect(mistakesOf({ from: 0, to: 2, link: 'https://example.org' })).toEqual([
      `${at}[1].options[0].format.label[0].link: esa propiedad no existe.`,
    ])
    expect(mistakesOf({ from: 0, to: 2, link: 'javascript:alert(1)' })[0]).toContain('una dirección completa')
  })
})

test('an address is completed, if it is one', () => {
  expect(linkOf(' https://example.org/a b')).toBeUndefined()
  expect(linkOf(' https://example.org/a ')).toBe('https://example.org/a')
  expect(linkOf('www.example.org')).toBe('https://www.example.org')
  expect(linkOf('example.org/bases?curso=1#plazo')).toBe('https://example.org/bases?curso=1#plazo')
  expect(linkOf('ayuda@example.org')).toBe('mailto:ayuda@example.org')
  for (const wrong of ['', 'bases', 'javascript:alert(1)', '/bases', 'ftp://example.org', 'a. b'])
    expect(linkOf(wrong)).toBeUndefined()
})
