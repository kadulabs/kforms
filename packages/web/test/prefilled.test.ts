import { newForm } from '@kaduforms/core'
import { beforeEach, describe, expect, test } from 'vitest'
import { moveDraft } from '../src/fill/draft.ts'
import { forgetBegun, forgetTab, invitationCodes } from '../src/fill/kept.ts'
import {
  beforeOf,
  beginNext,
  beginWith,
  copiedIn,
  hasBegunAnother,
  isOnAfter,
  prefilled,
  takeLink,
} from '../src/fill/prefilled.ts'

const form = newForm('Avería')
form.pages[0]!.blocks[0]!.questions = [
  { id: 'room', type: 'text', label: 'Aula' },
  { id: 'people', type: 'number', label: 'Personas', decimals: 1 },
  { id: 'what', type: 'text', label: 'Qué ha pasado' },
]

/** As in the browser, what it keeps are its properties. */
const storage = () => {
  const methods: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & ThisType<Record<string, string>> = {
    getItem(key) {
      return this[key] ?? null
    },
    setItem(key, value) {
      this[key] = value
    },
    removeItem(key) {
      delete this[key]
    },
  }
  return Object.create(methods) as Storage
}
let slug: string
let tests = 0
beforeEach(() => {
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  // What the browser does not let us keep stays in the page, and all these tests are in one.
  slug = `averia-${tests++}`
})
const open = (address: string, asked = address.replace(/#.*/, '')) => {
  const { pathname, hash } = new URL(address, 'https://forms.example.org')
  globalThis.location = { pathname, hash } as Location
  takeLink(asked, slug)
  return prefilled(slug, slug, { form, version: 1 })
}

test('what the link brings is already written, and nobody has touched it', () => {
  const { read } = open(`/${slug}#room=3.1&people=2.5&other=x`)
  expect(read()).toEqual({ written: { room: '3.1', people: '2,5' }, isUntouched: true })
  // In another step, or after signing in, the address no longer has it.
  expect(open(`/${slug}?step=2`, `/${slug}`).read().written).toEqual({ room: '3.1', people: '2,5' })
})

test('without a link, or with one of a part of the page, there is nothing', () => {
  expect(open(`/${slug}`).read()).toEqual({ written: {}, isUntouched: true })
  expect(open(`/${slug}#main`).read()).toEqual({ written: {}, isUntouched: true })
})

test('it is taken from the address with which the form was opened, whatever it is now', () => {
  expect(open('/k7m2p#room=3.1').read().written).toEqual({ room: '3.1' })
  expect(open('/embed/averia/#room=3.2', '/embed/averia').read().written).toEqual({ room: '3.2' })
})

test('the address of the page from which it is opened is not the one of its link', () => {
  expect(open('/manage/averia#room=3.1', '/averia').read().written).toEqual({})
})

test('what its person writes stays, also if it opens the same link again', () => {
  open(`/${slug}#room=3.1`).save({ room: '3.2', what: 'No hay luz' })
  expect(open(`/${slug}#room=3.1`).read()).toMatchObject({ written: { room: '3.2', what: 'No hay luz' } })
})

test('with another link, what it brings is what it says, and the rest stays', () => {
  open(`/${slug}#room=3.1`).save({ room: '3.1', what: 'No hay luz' })
  const { read } = open(`/${slug}#room=3.7`)
  expect(read().written).toEqual({ room: '3.7', what: 'No hay luz' })
  expect(read().written).toEqual({ room: '3.7', what: 'No hay luz' })
})

test('after erasing or sending, it begins again with the link', () => {
  const { read, save, clear } = open(`/${slug}#room=3.1`)
  save({ room: '3.2' })
  clear()
  expect(read()).toEqual({ written: { room: '3.1' }, isUntouched: true })
})

test('another one begins like the one that was sent, until it is sent or erased', () => {
  beginWith({ room: '3.1', people: 2.5, other: 'x' }, { slug })
  const { given, isCopy, read, save, clear } = open(`/${slug}`)
  const written = { room: '3.1', people: '2,5' }
  expect([given, isCopy, read()]).toEqual([written, true, { written, isUntouched: true }])
  save({ ...written, room: '3.2' })
  expect(open(`/${slug}`).read().written).toEqual({ room: '3.2', people: '2,5' })
  clear()
  expect(read()).toEqual({ written: {}, isUntouched: true })
  expect(open(`/${slug}`).isCopy).toBeUndefined()
})

test('to copy one is to lose the one that was half done, wherever it was', () => {
  const again = { slug, personId: 'marcos' }
  expect(hasBegunAnother(again)).toBe(false)
  for (const place of [slug, `${slug}.marcos`]) {
    prefilled(slug, place, { form, version: 1 }).save({ what: 'No hay luz' })
    expect(hasBegunAnother(again)).toBe(true)
    beginWith({ room: '3.1' }, again)
    expect(hasBegunAnother(again)).toBe(false)
    expect(prefilled(slug, `${slug}.marcos`, { form, version: 1 }).read().written).toEqual({ room: '3.1' })
  }
})

const withAccount = (person: string) => prefilled(slug, `${slug}.${person}`, { form, version: 1 })
const before = { title: 'Solicitud', number: 'ABCD-1234' }
const toMarcos = () => ({
  slug,
  language: 'es',
  title: 'Avería',
  answers: { room: '3.1' },
  after: 'x',
  personId: 'marcos',
})

describe('in a computer of many', () => {
  test('what somebody takes from another submission is not for who signs in later', () => {
    const next = toMarcos()
    beginNext(next, before)
    expect(withAccount('marcos')).toMatchObject({ given: { room: '3.1' }, before })
    expect(isOnAfter(next)).toBe(true)
    expect(withAccount('ines').given).toEqual({})
    expect(withAccount('ines').before).toBeUndefined()
    withAccount('ines').save({ what: 'No hay luz' })
    expect(beforeOf(slug, `${slug}.ines`)).toBeUndefined()
    expect(isOnAfter({ ...next, personId: 'ines' })).toBe(false)
  })

  test('what was begun without an account goes on with the one that signs in', () => {
    const { personId: _, ...unknown } = toMarcos()
    beginNext(unknown, before)
    expect(withAccount('marcos')).toMatchObject({ given: { room: '3.1' }, before })
  })

  test('to change of account keeps the link, and to sign out keeps nothing', () => {
    open(`/${slug}#room=3.7`)
    invitationCodes.keep(slug, 'code')
    beginNext(toMarcos(), before)
    forgetBegun()
    expect(withAccount('marcos')).toMatchObject({ given: { room: '3.7' } })
    expect(withAccount('marcos').before).toBeUndefined()
    expect(Object.keys(sessionStorage)).toHaveLength(2)
    forgetTab()
    expect(Object.keys(sessionStorage)).toEqual([])
  })
})

test('the last thing that was opened is the right one, be it a link or a copy', () => {
  open(`/${slug}#room=3.1`)
  beginWith({ room: '3.2' }, { slug })
  expect(open(`/${slug}`).read().written).toEqual({ room: '3.2' })
  const { isCopy, read } = open(`/${slug}#room=3.3`)
  expect([isCopy, read().written]).toEqual([undefined, { room: '3.3' }])
})

test('neither its files nor what was accepted are copied, nor what the form no longer admits', () => {
  const now = newForm('Avería')
  now.pages[0]!.blocks[0]!.questions = [
    { id: 'room', type: 'text', label: 'Aula' },
    { id: 'kind', type: 'choice', label: 'De qué es', options: [{ id: 'light', label: 'Luz' }] },
    { id: 'photo', type: 'file', label: 'Foto' },
    { id: 'terms', type: 'consent', label: 'Datos', text: 'Lo leerá mantenimiento.', accept: 'Lo acepto' },
  ]
  const photo = [{ id: 'f1', name: 'foto.jpg', size: 10 }]
  const answers = { room: '3.1', kind: { option: 'water' }, photo, terms: true, people: 2 }
  expect(copiedIn(now, answers)).toEqual({ room: '3.1' })
})

test('the draft goes to another place with its link', () => {
  open(`/${slug}#room=3.1`).save({ room: '3.2' })
  moveDraft(slug, `${slug}.ines`)
  expect(prefilled(slug, `${slug}.ines`, { form, version: 1 }).read().written).toEqual({ room: '3.2' })
})

test('what was accepted in a version of the form is accepted again in the next one', () => {
  const rules = { id: 'rules', type: 'consent', label: 'Acepto las bases' } as const
  const withRules = { ...form, pages: [{ ...form.pages[0]!, blocks: [{ id: 'b1', questions: [rules] }] }] }
  const at = (version: number) => prefilled(slug, slug, { form: withRules, version })
  at(1).save({ room: '3.1', rules: true })
  expect(at(1).read().written).toEqual({ room: '3.1', rules: true })
  expect(at(2).read().written).toEqual({ room: '3.1' })
})
