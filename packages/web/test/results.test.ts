import { type Answer, type Question, type Summary, summaryOf } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { dayLabels, numberLabels, timeLabels } from '../src/results/labels.tsx'
import { readerOf } from '../src/results/reader.tsx'
import { es } from '../src/results/words/es.ts'
import { dayRange } from '../src/when.ts'

const reader = readerOf(es)
const { averageOf, percentage } = reader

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
  const { labels, note } = numberLabels(summary('numbers', 'number', values).groups, reader)
  return { labels: read(labels), note }
}
const days = (...values: string[]) => {
  const { heading, labels, note } = dayLabels(summary('days', 'date', values), reader)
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

  test('times', () => {
    const times = (...values: string[]) => timeLabels(summary('times', 'time', values).groups, reader)
    expect(times('09:30', '10:30')).toEqual({ labels: ['09:30', '10:00', '10:30'] })
    expect(times('09:00', '16:30')).toEqual({
      labels: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
      note: 'Debajo de cada columna, la hora en la que empieza.',
    })
    const ends = [
      { to: '10:00', count: 6 },
      { from: '11:00', count: 4 },
    ]
    expect(timeLabels(ends, reader)).toEqual({ labels: ['10:00 o antes', '11:00 o después'] })
  })

  test('the ones of both ends do not say where they begin or end', () => {
    const { labels } = numberLabels(
      [
        { to: 4, count: 3 },
        { from: 5, to: 9, count: 6 },
        { from: 10, count: 3 },
      ],
      reader,
    )
    expect(read(labels)).toEqual(['Hasta 4', '5–9', '10 o más'])
    const ends = (unit: 'day' | 'week' | 'month' | 'year', to: string, from: string) =>
      read(
        dayLabels(
          {
            kind: 'days',
            unit,
            groups: [
              { to, count: 3 },
              { from, count: 3 },
            ],
          },
          reader,
        ).labels,
      )
    expect(ends('day', '2026-11-08', '2026-11-09')).toEqual(['Antes del 9 nov', 'Desde el 9 nov'])
    expect(ends('week', '2026-11-01', '2026-11-02')).toEqual(['Antes del 2 nov', 'Desde el 2 nov'])
    expect(ends('month', '2026-10-31', '2026-11-01')).toEqual(['Antes de nov 2026', 'Desde nov 2026'])
    expect(ends('year', '2024-12-31', '2025-01-01')).toEqual(['Antes de 2025', 'Desde 2025'])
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
