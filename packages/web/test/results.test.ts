import { type Answer, type Question, type Summary, summaryOf } from '@kforms/core'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { averageOf, percentage } from '../src/results/amounts.ts'
import { dayLabels, numberLabels } from '../src/results/labels.tsx'
import { dayRange } from '../src/when.ts'

test.each([
  [1, 3, '33 %'],
  [0, 9, '0 %'],
  [0, 0, '0 %'],
  [1, 500, '<1 %'],
])('%i of %i is %s', (count, total, expected) => {
  expect(percentage(count, total).replace('\u00a0', ' ')).toBe(expected)
})

test('an average has one decimal more than what it comes from', () => {
  expect(averageOf(5.5667, 1, 12)).toBe('5,6')
  expect(averageOf(1.7249, 1.65, 1.8)).toBe('1,725')
  expect(averageOf(-3.26, -5, 0)).toBe('−3,3')
})

function summary<Kind extends Summary['kind']>(kind: Kind, type: Question['type'], answers: Answer[]) {
  const question = { id: 'q', type, label: '' } as Question
  const given = answers.map((answer) => ({ answer, from: undefined }))
  const found = summaryOf({ question, before: [], isGone: false, given })
  if (found?.kind !== kind) throw new Error(found?.kind)
  return found as Extract<Summary, { kind: Kind }>
}

/** What is read, with what is only listened to between brackets. */
const read = (labels: ReactNode[]) =>
  labels.map((label) =>
    renderToStaticMarkup(label)
      .replaceAll(/<span class="visually-hidden">(.*?)<\/span>/g, '($1)')
      .replaceAll(/<[^>]+>/g, '')
      .replaceAll('\u00a0', ' '),
  )

const numbers = (...values: number[]) => {
  const { labels, note } = numberLabels(summary('numbers', 'number', values).groups)
  return { labels: read(labels), note }
}
const days = (...values: string[]) => {
  const { heading, labels, note } = dayLabels(summary('days', 'date', values))
  return { heading, labels: read(labels), note }
}
const range = (first: string, last: string) => dayRange(new Date(first), new Date(last))

describe('what goes under each column', () => {
  test('numbers, one by one or in groups', () => {
    expect(numbers(1, 2, 3)).toEqual({ labels: ['1', '2', '3'], note: undefined })
    expect(numbers(0, 29).labels.slice(0, 2)).toEqual(['0–4', '5–9'])
  })

  test('enormous numbers do not fit, so only where they begin', () => {
    const { labels, note } = numbers(1_000_000, 12_000_000)
    expect(labels[0]).toBe('1 M(De 1.000.000 a 1.999.999)')
    expect(note).toBe('Debajo de cada columna, el número en el que empieza.')
  })

  test('days, with their month when it changes', () => {
    expect(days('2027-01-30', '2027-02-02')).toEqual({
      heading: 'Día',
      labels: ['30 ene', '31 (ene)', '1 feb', '2 (feb)'],
      note: undefined,
    })
  })

  test('weeks, months and years', () => {
    expect(days('2027-01-01', '2027-02-01').labels.slice(0, 2)).toEqual(['28 dic', '4 ene'])
    expect(days('2027-01-01', '2027-05-01')).toMatchObject({
      labels: ['ene (2027)', 'feb (2027)', 'mar (2027)', 'abr (2027)', 'may (2027)'],
      note: 'Cada columna es un mes de 2027.',
    })
    const months = days('2026-11-01', '2027-03-01')
    expect(months.labels).toEqual(['nov 2026', 'dic (2026)', 'ene 2027', 'feb (2027)', 'mar (2027)'])
    expect(months.note).toBe('Cada columna es un mes.')
    expect(days('2020-01-01', '2024-01-01').labels[0]).toBe('2020')
    expect(days('1950-01-01', '2004-01-01').labels[0]).toBe('1950–1954')
  })
})

test('from when to when', () => {
  expect(range('2026-12-01T10:00', '2026-12-01T19:00')).toBe('El 1 de diciembre de 2026')
  expect(range('2026-12-01T10:00', '2026-12-30T10:00')).toBe('Del 1 al 30 de diciembre de 2026')
  expect(range('2026-11-03T10:00', '2026-12-30T10:00')).toBe('Del 3 de noviembre al 30 de diciembre de 2026')
  expect(range('2026-11-03T10:00', '2027-01-30T10:00')).toBe(
    'Del 3 de noviembre de 2026 al 30 de enero de 2027',
  )
})
