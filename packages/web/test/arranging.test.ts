import { mostInLayout, type SummaryLayout } from '@kaduforms/api'
import { type Form, newForm, newQuestion } from '@kaduforms/core'
import { expect, test } from 'vitest'
import {
  aboutIn,
  chartOf,
  type DraftPart,
  draftOf,
  groupsFor,
  layoutOf,
  movedChart,
  movedPart,
  nameIn,
  withCharts,
  withoutChart,
} from '../src/results/arranging.ts'
import { readFilter, writeFilter } from '../src/results/filter.ts'

const layout: SummaryLayout = {
  parts: [
    { title: 'Cómo van', charts: [{ about: 'states' }, { question: 'people', by: 'faculty' }] },
    { title: 'Lo demás', charts: [{ question: 'why' }] },
  ],
}
const names = (parts: DraftPart[]) => parts.map(({ charts }) => charts.map(nameIn))

test('what has been chosen is written and read', () => {
  expect(layoutOf(draftOf(layout))).toEqual(layout)
  expect(draftOf(undefined)).toMatchObject([{ title: '', charts: [] }])
  // A part without charts is not kept.
  expect(layoutOf(draftOf(undefined))).toEqual({ parts: [] })
  expect(chartOf('.states')).toEqual({ about: 'states' })
  expect(chartOf('faculty')).toEqual({ question: 'faculty' })
})

test('a chart goes up and down, also to another part', () => {
  const parts = draftOf(layout)
  const [states, people] = parts[0]!.charts
  const why = parts[1]!.charts[0]!
  expect(names(movedChart(parts, states!.key, 1))).toEqual([['people', '.states'], ['why']])
  expect(names(movedChart(parts, people!.key, 1))).toEqual([['.states'], ['people', 'why']])
  expect(names(movedChart(parts, why.key, -1))).toEqual([['.states', 'people', 'why'], []])
  expect(movedChart(parts, states!.key, -1)).toBe(parts)
  expect(movedChart(parts, why.key, 1)).toBe(parts)
  const many = Array.from({ length: mostInLayout.charts }, () => ({ question: 'people' }))
  const full = draftOf({ parts: [layout.parts[0]!, { title: '', charts: many }] })
  expect(movedChart(full, full[0]!.charts[1]!.key, 1)).toBe(full)
})

test('some are added at the end of a part, and the same one can be twice', () => {
  const parts = draftOf(layout)
  const more = withCharts(parts, parts[1]!.key, [{ question: 'faculty' }, { question: 'why' }])
  expect(names(more)).toEqual([
    ['.states', 'people'],
    ['why', 'faculty', 'why'],
  ])
  expect(names(withoutChart(more, more[1]!.charts[0]!.key))[1]).toEqual(['faculty', 'why'])
  expect(names(movedPart(parts, parts[1]!.key, -1))).toEqual([['why'], ['.states', 'people']])
  expect(movedPart(parts, parts[1]!.key, 1)).toBe(parts)
})

test('only what has something to say of the form is offered', () => {
  const form: Form = { ...newForm('El comedor'), request: true }
  const questions = (['choice', 'number', 'text', 'yes-no'] as const).map((type) => ({
    ...newQuestion(type),
    id: type,
  }))
  form.pages[0]!.blocks[0]!.questions = questions
  expect(aboutIn(form)).toEqual(['arrivals', 'states', 'time'])
  const groupsOf = (name: string) => groupsFor(form, chartOf(name)).map(({ id }) => id)
  expect(groupsOf('number')).toEqual(['choice', 'yes-no'])
  expect(groupsOf('choice')).toEqual(['yes-no'])
  expect(groupsOf('.time')).toEqual(['choice', 'yes-no'])
  expect(groupsOf('text')).toEqual([])
  expect(groupsOf('.arrivals')).toEqual([])
})

test('that all of it is seen is in the address', () => {
  expect(readFilter(new URLSearchParams('?show=all'))).toMatchObject({ isWhole: true })
  expect(readFilter(new URLSearchParams('?show=some'))).not.toHaveProperty('isWhole')
  expect(writeFilter({ only: [], isWhole: true })).toBe('?show=all')
  expect(writeFilter({ only: [], isWhole: false })).toBe('')
})
