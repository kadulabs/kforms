import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  addAfter,
  addInside,
  addLanguage,
  change,
  changeForm,
  changeLook,
  duplicate,
  findPart,
  type Form,
  merge,
  move,
  moveInside,
  newForm,
  putBack,
  type Question,
  questionsOf,
  readForm,
  readText,
  remove,
  removeLanguage,
  stillClashing,
  textsOf,
  touchedIn,
  translate,
  withTheirs,
  writeText,
} from '../src/index.ts'

const question = (id: string): Question => ({ id, type: 'email', label: id.toUpperCase() })
const form: Form = {
  ...newForm('Título'),
  pages: [
    {
      id: 'one',
      title: 'Uno',
      blocks: [
        { id: 'a', questions: [question('q1'), question('q2'), question('q3')] },
        { id: 'b', title: 'B', questions: [] },
      ],
    },
    {
      id: 'two',
      title: 'Dos',
      blocks: [
        {
          id: 'c',
          questions: [
            {
              id: 'items',
              type: 'choice',
              label: 'Material',
              options: [
                { id: 'camera', label: 'Cámara' },
                { id: 'screen', label: 'Pantalla' },
                { id: 'label', label: 'Etiqueta' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
/** `one(a(q1 q2 q3) b()) two(c(items))` */
const outline = ({ pages }: Form) =>
  pages
    .map(
      ({ id, blocks }) =>
        `${id}(${blocks.map((block) => `${block.id}(${block.questions.map((each) => each.id).join(' ')})`).join(' ')})`,
    )
    .join(' ')
const label = (each: Form, id: string) => readText(each, `${id}.label`)?.text
const options = (each: Form) => {
  const { part } = findPart(each, 'items')!
  return 'options' in part ? part.options.map((option) => `${option.id} ${option.label}`) : []
}

const jump = (target: string) => change(form, 'items', { goTo: { label: target } })
const undo = (before: Form, after: Form, now: Form) => merge(after, before, now, 'theirs')

describe('what each one has changed is there', () => {
  test('in different questions, and in different things of the same one', () => {
    const mine = change(change(form, 'q1', { label: 'Mío' }), 'q2', { required: true })
    const theirs = change(change(form, 'q2', { help: 'Suya' }), 'q3', { label: 'Suyo' })
    const { form: both, clashes, changes } = merge(form, mine, theirs)
    expect(clashes).toEqual([])
    expect(findPart(both, 'q2')!.part).toMatchObject({ label: 'Q2', required: true, help: 'Suya' })
    expect([label(both, 'q1'), label(both, 'q3')]).toEqual(['Mío', 'Suyo'])
    expect(changes).toEqual({ mine: 2, theirs: 2 })
  })

  test('in what is said of the form, and in how it is seen', () => {
    const mine = changeLook(changeForm(form, { contact: 'aulas@example.org' }), { cover: 'top' })
    const theirs = changeLook(changeForm(form, { summary: 'Para pedir' }), { theme: 'own', color: '#2b50ec' })
    // The look was not there: each one has made its own, and the last one wins.
    expect(merge(form, mine, theirs).form).toMatchObject({
      contact: 'aulas@example.org',
      summary: 'Para pedir',
      look: { cover: 'top' },
    })
    const base = changeLook(form, { theme: 'sea' })
    const { form: both } = merge(
      base,
      changeLook(base, { cover: 'top' }),
      changeLook(base, { theme: 'own', color: '#2b50ec' }),
    )
    expect(both.look).toEqual({ cover: 'top', theme: 'own', color: '#2b50ec' })
  })

  test('if only one has changed something, it is all of it as that one has left it', () => {
    const changed = move(remove(change(form, 'q1', { label: '' }), 'q2'), 'c', 1)
    expect(merge(form, changed, form)).toEqual({
      form: changed,
      clashes: [],
      changes: { mine: 2, theirs: 0 },
    })
    expect(merge(form, form, changed).form).toEqual(changed)
    expect(merge(form, changed, changed).form).toEqual(changed)
  })

  test('of what is chosen, the last one', () => {
    const mine = change(form, 'items', { showIf: { question: 'q1', answers: ['yes'] } })
    const theirs = change(form, 'items', { showIf: { question: 'q2', answers: ['no'] } })
    const { form: both, clashes } = merge(form, mine, theirs)
    expect([findPart(both, 'items')!.part.showIf, clashes]).toEqual([
      { question: 'q1', answers: ['yes'] },
      [],
    ])
  })

  test('an image is a whole one', () => {
    const image = { sha256: 'a'.repeat(64), width: 800, height: 600, alt: 'Una' }
    const base = change(form, 'q1', { image })
    const mine = change(base, 'q1', { image: { ...image, sha256: 'b'.repeat(64) } })
    const theirs = change(base, 'q1', { image: { ...image, sha256: 'c'.repeat(64), width: 300, wide: true } })
    expect(findPart(merge(base, mine, theirs).form, 'q1')!.part).toMatchObject({
      image: { sha256: 'b'.repeat(64), width: 800, wide: true },
    })
  })
})

describe('the same text', () => {
  const mine = change(form, 'q1', { label: 'El mío', format: { label: [{ from: 0, to: 2, bold: true }] } })
  const theirs = change(form, 'q1', { label: 'El suyo' })

  test('has to be decided, and the two of them are kept', () => {
    const { form: both, clashes } = merge(form, mine, theirs)
    expect(label(both, 'q1')).toBe('El mío')
    expect(clashes).toEqual([{ place: 'q1.label', theirs: { text: 'El suyo', marks: undefined } }])
    expect(withTheirs(both, clashes)).toEqual(theirs)
    expect(stillClashing(both, clashes)).toEqual(clashes)
    expect(stillClashing(change(both, 'q1', { label: 'El suyo', format: undefined }), clashes)).toEqual([])
    expect(stillClashing(remove(both, 'q1'), clashes)).toEqual([])
  })

  test('if they have written the same, there is nothing to decide', () => {
    expect(merge(form, theirs, change(form, 'q1', { label: 'El suyo' })).clashes).toEqual([])
  })

  test('its format goes with it', () => {
    const { form: both } = merge(form, change(form, 'q1', { required: true }), mine)
    expect(findPart(both, 'q1')!.part).toMatchObject({
      required: true,
      label: 'El mío',
      format: { label: [{ from: 0, to: 2, bold: true }] },
    })
  })

  test('also when one of them has left it blank', () => {
    const base = change(form, 'q1', { help: 'Una ayuda' })
    const { form: both, clashes } = merge(
      base,
      change(base, 'q1', { help: 'Otra ayuda' }),
      change(base, 'q1', { help: undefined }),
    )
    expect(clashes).toEqual([{ place: 'q1.help', theirs: { text: undefined, marks: undefined } }])
    expect('help' in findPart(withTheirs(both, clashes), 'q1')!.part).toBe(false)
  })

  test('is in every place that has texts', () => {
    const texts = textsOf(change(form, 'items', { help: 'Marca una' }))
    const base = change(form, 'items', { help: 'Marca una' })
    const all = (says: string) =>
      texts.reduce((next, { key }) => writeText(next, key, { text: `${key} ${says}` }), base)
    const { form: both, clashes } = merge(base, all('mío'), all('suyo'))
    expect(both).toEqual(all('mío'))
    expect(clashes.map(({ place }) => place).toSorted()).toEqual(texts.map(({ key }) => key).toSorted())
    expect(withTheirs(both, clashes)).toEqual(all('suyo'))
  })

  test('the answer where a jump starts can be called as a text', () => {
    const { form: both, clashes } = merge(jump('two'), jump('one'), jump('#end'))
    expect([findPart(both, 'items')!.part, clashes]).toMatchObject([{ goTo: { label: 'one' } }, []])
  })
})

describe('what is added, removed and moved', () => {
  test('what each one adds is after the same thing, and first what arrived first', () => {
    const mine = addAfter(addInside(form, 'a', question('mine')), 'q1', question('mine-too'))
    const theirs = addAfter(addInside(form, 'a', question('theirs')), 'q1', question('theirs-too'))
    expect(outline(merge(form, mine, theirs).form)).toBe(
      'one(a(q1 theirs-too mine-too q2 q3 theirs mine) b()) two(c(items))',
    )
  })

  test('what one removes is not there', () => {
    expect(outline(merge(form, change(form, 'q1', { label: 'Uno' }), remove(form, 'q2')).form)).toBe(
      'one(a(q1 q3) b()) two(c(items))',
    )
    expect(outline(merge(form, remove(form, 'one'), form).form)).toBe('two(c(items))')
  })

  test('unless the other one has changed it', () => {
    const changed = change(form, 'q2', { label: 'Cambiada' })
    for (const both of [merge(form, remove(form, 'q2'), changed), merge(form, changed, remove(form, 'q2'))]) {
      expect(outline(both.form)).toBe(outline(form))
      expect(label(both.form, 'q2')).toBe('Cambiada')
    }
  })

  test('a question that has been changed brings its block and its page, and nothing else', () => {
    const { form: both } = merge(form, remove(form, 'one'), change(form, 'q2', { required: true }))
    expect(outline(both)).toBe('one(a(q2)) two(c(items))')
  })

  test('one moves a question and the other one changes it', () => {
    const { form: both } = merge(form, moveInside(form, 'q2', 'c'), change(form, 'q2', { label: 'Cambiada' }))
    expect(outline(both)).toBe('one(a(q1 q3) b()) two(c(items q2))')
    expect(label(both, 'q2')).toBe('Cambiada')
  })

  test('one moves something to a block that the other one removes', () => {
    expect(outline(merge(form, moveInside(form, 'q2', 'b'), remove(form, 'b')).form)).toBe(
      'one(a(q1 q3) b(q2)) two(c(items))',
    )
  })

  test('the two of them move the same thing: it is only in one place', () => {
    const mine = moveInside(form, 'q2', 'c')
    const theirs = moveInside(form, 'q2', 'b')
    expect(outline(merge(form, mine, theirs).form)).toBe('one(a(q1 q3) b()) two(c(items q2))')
    expect(outline(merge(form, mine, theirs, 'theirs').form)).toBe('one(a(q1 q3) b(q2)) two(c(items))')
  })

  test('the order of one and what the other one adds', () => {
    const { form: both } = merge(form, move(form, 'q3', -1), addAfter(form, 'q3', question('new')))
    expect(outline(both)).toBe('one(a(q1 q3 q2 new) b()) two(c(items))')
  })

  test('each one removes one of the two pages: there is always one', () => {
    expect(outline(merge(form, remove(form, 'one'), remove(form, 'two')).form)).toBe('one()')
  })

  test('the options are put together in the same way', () => {
    const { part } = findPart(form, 'items')!
    const list = 'options' in part ? part.options : []
    const mine = change(form, 'items', {
      options: [
        ...list.with(0, { id: 'camera', label: 'Cámara de vídeo' }),
        { id: 'mine', label: 'Trípode' },
      ],
    })
    const theirs = change(form, 'items', {
      options: [list[1]!, list[0]!, { id: 'theirs', label: 'Altavoz' }],
    })
    expect(options(merge(form, mine, theirs).form)).toEqual([
      'screen Pantalla',
      'camera Cámara de vídeo',
      'theirs Altavoz',
      'mine Trípode',
    ])
  })
})

describe('the languages', () => {
  const textOf = (key: string) => textsOf(form).find((text) => text.key === key)!
  const translated = translate(form, 'en', textOf('q1.label'), { text: 'One' })

  test('each one translates some texts', () => {
    const mine = translate(translated, 'en', textOf('q2.label'), { text: 'Two' })
    const theirs = translate(translated, 'en', textOf('q3.label'), { text: 'Three' })
    const { form: both, clashes } = merge(translated, mine, theirs)
    expect(clashes).toEqual([])
    expect(
      Object.entries(both.translations!['en']!.texts).map(([key, { text }]) => `${key} ${text}`),
    ).toEqual(['q1.label One', 'q3.label Three', 'q2.label Two'])
  })

  test('the same text has to be decided', () => {
    const mine = translate(translated, 'en', textOf('q1.label'), { text: 'Mine' })
    const theirs = translate(translated, 'en', textOf('q1.label'), { text: 'Theirs' })
    const { form: both, clashes } = merge(translated, mine, theirs)
    expect([both, clashes.map(({ place }) => place)]).toEqual([mine, ['en/q1.label']])
    expect(withTheirs(both, clashes)).toEqual(theirs)
  })

  test('one removes a language that the other one is writing', () => {
    const theirs = translate(translated, 'en', textOf('q2.label'), { text: 'Two' })
    expect(merge(translated, removeLanguage(translated, 'en'), theirs).form).toEqual(theirs)
    expect(merge(translated, removeLanguage(translated, 'en'), translated).form).toEqual(form)
    const { form: both } = merge(form, addLanguage(form, 'en'), addLanguage(form, 'fr'))
    expect(Object.keys(both.translations!).toSorted()).toEqual(['en', 'fr'])
  })

  test('what is removed takes its texts, and what stays has them', () => {
    const removed = remove(translated, 'q1')
    const other = translate(translated, 'en', textOf('q1.label'), { text: 'The first one' })
    expect(merge(translated, removed, other).form.translations!['en']!.texts).toEqual({})
    const { form: both } = merge(translated, removed, change(translated, 'q1', { required: true }))
    expect(both.translations).toEqual(translated.translations)
  })
})

describe('only what somebody did is undone', () => {
  test('and what others have done since then stays', () => {
    const after = remove(form, 'q2')
    const now = change(after, 'q1', { label: 'Suyo' })
    const { form: undone } = undo(form, after, now)
    expect(outline(undone)).toBe(outline(form))
    expect(label(undone, 'q1')).toBe('Suyo')
  })

  test('a text that somebody else has written over is not touched', () => {
    const after = change(form, 'q1', { label: 'Mío' })
    const now = change(form, 'q1', { label: 'Suyo' })
    expect(undo(form, after, now)).toMatchObject({ form: now, clashes: [] })
  })

  test('something that was added goes away, unless somebody else is changing it', () => {
    const after = addInside(form, 'b', question('new'))
    expect(outline(undo(form, after, change(after, 'q1', { required: true })).form)).toBe(outline(form))
    expect(outline(undo(form, after, change(after, 'new', { required: true })).form)).toBe(outline(after))
  })
})

test('what somebody else has removed can be put back, with its block and its translations', () => {
  const before = translate(
    form,
    'en',
    textsOf(form).find(({ key }) => key === 'q2.label')!,
    { text: 'Two' },
  )
  const now = change(remove(remove(before, 'q2'), 'q3'), 'q1', { label: 'Suyo' })
  const back = putBack(now, before, 'q2')
  expect(outline(back)).toBe('one(a(q1 q2) b()) two(c(items))')
  expect([label(back, 'q1'), readText(back, 'en/q2.label')?.text]).toEqual(['Suyo', 'Two'])
  expect(outline(putBack(remove(before, 'a'), before, 'q2'))).toBe('one(a(q2) b()) two(c(items))')
  expect(putBack(before, before, 'q2')).toEqual(before)
})

test('it says what is different, by its part', () => {
  const touched = (next: Form) => touchedIn(form, next)
  expect(touched(form)).toEqual([])
  expect(touched(change(form, 'q1', { label: 'Uno' }))).toEqual(['q1'])
  expect(touched(change(form, 'a', { title: 'A' }))).toEqual(['a'])
  expect(touched(changeForm(form, { title: 'Otro' }))).toEqual(['/card'])
  expect(touched(changeLook(form, { theme: 'sea' }))).toEqual(['/look'])
  expect(touched(addLanguage(form, 'en'))).toEqual(['/languages'])
  expect(touched(move(form, 'q1', 1))).toEqual(['/order'])
  expect(touched(moveInside(form, 'q1', 'c'))).toEqual(['/order'])
  expect(touched(remove(form, 'two'))).toEqual(['two', 'c', 'items'])
})

/** Always the same ones, so that what fails is seen again. */
function random(seed: number) {
  let state = seed
  return (below: number) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff
    return (state >> 8) % below
  }
}

test('whatever the two of them do, there is a form, and what only one of them has written is not lost', () => {
  const example = JSON.parse(
    readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
  ) as Form
  for (let seed = 1; seed <= 150; seed++) {
    const below = random(seed)
    const written: string[] = []
    const work = (who: string) => {
      let next = example
      for (let times = 1 + below(6); times > 0; times--) {
        const ids = next.pages.flatMap((page) => [
          page.id,
          ...page.blocks.flatMap((block) => [block.id, ...block.questions.map((each) => each.id)]),
        ])
        const id = ids[below(ids.length)]!
        const kind = below(6)
        if (kind === 0) next = remove(next, id)
        else if (kind === 1) next = move(next, id, below(2) ? 1 : -1)
        else if (kind === 2) next = duplicate(next, id)
        else if (kind === 3) {
          const page = next.pages[below(next.pages.length)]!
          const into = findPart(next, id)?.kind === 'block' ? page.id : page.blocks[0]?.id
          if (into) next = moveInside(next, id, into)
        } else {
          const [place] = textsOf(next).filter(({ key }) => key.startsWith(`${id}.`))
          if (place) next = writeText(next, place.key, { text: `${who} ${seed} ${times}` })
        }
      }
      const texts = textsOf(next).map(({ text }) => text)
      written.push(...texts.filter((text) => text.startsWith(`${who} `)))
      return next
    }
    const [mine, theirs] = [work('mine'), work('theirs')]
    const { form: both, clashes } = merge(example, mine, theirs)
    expect(readForm(both), `seed ${seed}`).toEqual({ form: both })
    const texts = [...textsOf(both).map(({ text }) => text), ...clashes.map(({ theirs: said }) => said.text)]
    expect(
      written.filter((text) => !texts.includes(text)),
      `seed ${seed}`,
    ).toEqual([])
    const saved = withTheirs(both, clashes)
    expect(readForm(saved), `seed ${seed}`).toEqual({ form: saved })
    // The other one receives it, without having done anything else.
    expect(merge(theirs, theirs, saved).form, `seed ${seed}`).toEqual(saved)
    expect(new Set(questionsOf(both.pages).map(({ id }) => id)).size).toBe(questionsOf(both.pages).length)
  }
})
