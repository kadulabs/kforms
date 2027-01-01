import type { DraftAuthor } from '@kaduforms/api'
import { addAfter, change, changeForm, changeLook, type Form, move, newPage, textsOf } from '@kaduforms/core'
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { initialsOf } from '../src/edit/names.ts'
import { fieldOf, hasField } from '../src/edit/text-places.ts'
import { signedChanges } from '../src/publish/change-list.tsx'

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../examples/${name}.json`, import.meta.url), 'utf8')) as Form
const example = read('material-audiovisual')
const quiz = read('seguridad-laboratorio')

const by = (part: string, name: string): DraftAuthor => ({
  part,
  name,
  email: '',
  isYou: name === 'Inés',
  revision: 2,
})

test('the letters of somebody', () => {
  const names = ['Marcos Vidal', 'Nuria Casal Pons', 'María de la Torre', 'Inés', 'álex o’neill', 'X', '']
  expect(names.map(initialsOf)).toEqual(['MV', 'NC', 'MT', 'IN', 'ÁO', 'X', ''])
})

describe('where each text is written', () => {
  test('in the data of the form, in a part of it, and in its languages', () => {
    const places = ['title', 'summary', 'look.banner.alt', 'you.title', 'people.help', 'people.message']
    expect(places.map((place) => Object.values(fieldOf(place)).join(' '))).toEqual([
      ' property-first',
      ' form-summary',
      '/look image-alt',
      'you property-first',
      'people help',
      'people message',
    ])
    expect(fieldOf('items.options.camera.label')).toEqual({ part: 'items', field: 'edited-option-camera' })
    expect(fieldOf('items.options.camera.description').field).toBe('edited-option-camera-more')
    expect(fieldOf('items.options.camera.image.alt').field).toBe('edited-option-camera-alt')
    expect(fieldOf('people.documents.model.title')).toEqual({ part: 'people', field: 'document-model' })
    expect(fieldOf('en/people.help')).toEqual({ part: '/languages/en', field: 'translation-people.help' })
  })

  test('what is said in a questionnaire, only while it is one', () => {
    expect(fieldOf('spill.answerKey.messages.water')).toEqual({ part: 'spill', field: 'said-water' })
    expect(fieldOf('spill.answerKey.explanation')).toEqual({ part: 'spill', field: 'explanation' })
    expect(fieldOf('burn.answerKey.guide')).toEqual({ part: 'burn', field: 'guide' })
    expect(hasField(quiz, 'spill.answerKey.explanation')).toBe(true)
    expect(hasField({ ...quiz, quiz: false }, 'spill.answerKey.explanation')).toBe(false)
  })

  test('all the texts of a form have a place', () => {
    for (const form of [example, quiz]) {
      const fields = textsOf(form).map(({ key }) => Object.values(fieldOf(key)).join(' '))
      expect(new Set(fields).size).toBe(fields.length)
    }
  })

  test('the message of a question only with a limit, and an image only where it is seen', () => {
    expect(hasField(example, 'people.message')).toBe(true)
    expect(hasField(change(example, 'people', { min: undefined, max: undefined }), 'people.message')).toBe(
      false,
    )
    expect(hasField(example, 'items.options.camera.image.alt')).toBe(true)
    expect(hasField(example, 'en/people.message')).toBe(true)
  })
})

describe('who has changed each thing', () => {
  const page = newPage()
  const next = changeLook(
    changeForm(change(change(example, 'people', { help: 'Otra' }), 'email', { label: 'Tu correo' }), {
      title: 'Otro',
    }),
    { theme: 'sea' },
  )
  const all = addAfter(move(next, 'items', 1), 'you', page)

  test('beside what it is', () => {
    const authors = [
      by('people', 'Marcos Vidal'),
      by('people', 'Inés'),
      by('email', 'Nuria Casal'),
      by('/card', 'Inés'),
      by('/look', 'Marcos Vidal'),
      by('/order', 'Nuria Casal'),
      by(page.id, 'Marcos Vidal'),
    ]
    expect(
      signedChanges(example, all, 0, authors)
        .map(({ id, who }) => `${id}: ${who ?? ''}`)
        .toSorted(),
    ).toEqual([
      'card: Tú',
      'email: Nuria Casal',
      'look: Marcos Vidal',
      'order: Nuria Casal',
      'parts: Nuria Casal y Marcos Vidal',
      'people: Tú y Marcos Vidal',
    ])
  })

  test('not if there is nobody else, nor if it is not known', () => {
    expect(signedChanges(example, all, 0, [by('people', 'Inés')])[0]).not.toHaveProperty('who')
    const [first] = signedChanges(example, all, 0, [by('nothing', 'Marcos Vidal')])
    expect(first).not.toHaveProperty('who')
  })
})
