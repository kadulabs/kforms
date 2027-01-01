import { describe, expect, test } from 'vitest'
import {
  addAfter,
  addInside,
  addLanguage,
  addState,
  addTeam,
  type Answers,
  asOffered,
  change,
  checkAnswers,
  checkTeam,
  compareForms,
  duplicate,
  everyFilled,
  findPart,
  type Form,
  imagesOf,
  merge,
  missingFor,
  move,
  newForm,
  newQuestion,
  onDay,
  type Question,
  questionsOf,
  readForm,
  readText,
  recalculateTeam,
  remove,
  removeState,
  resultOf,
  reviewForm,
  seenWith,
  teamQuestionsOf,
  progressOf,
  textsByPage,
  textsOf,
  textsToTranslate,
  toldOf,
  touchedIn,
  translate,
  translated,
  writeForm,
  writeText,
} from '../src/index.ts'

// What the unit fills in of what has been sent. Who answers never knows of it.

const granted = {
  id: 'granted',
  type: 'number',
  label: 'Importe concedido',
  decimals: 2,
  max: 1000,
  told: true,
} as const
const form: Form = {
  ...newForm('Ayudas'),
  request: true,
  pages: [
    {
      id: 'aid',
      title: '',
      blocks: [
        {
          id: 'what',
          questions: [
            {
              id: 'kind',
              type: 'choice',
              label: 'Para qué',
              options: [
                { id: 'trip', label: 'Un viaje' },
                { id: 'course', label: 'Un curso' },
              ],
            },
            { id: 'cost', type: 'number', label: 'Cuánto cuesta' },
            { id: 'half', type: 'number', label: 'La mitad', calculation: { formula: '{cost} / 2' } },
          ],
        },
      ],
    },
  ],
  team: {
    id: 'team',
    title: '',
    blocks: [
      {
        id: 'checks',
        questions: [
          { id: 'checked', type: 'yes-no', label: 'Está todo' },
          {
            id: 'nights',
            type: 'number',
            label: 'Noches',
            showIf: { question: 'kind', answers: ['trip'] },
          },
          granted,
          {
            id: 'left',
            type: 'number',
            label: 'Lo que pone quien la pide',
            calculation: { formula: '{cost} - {granted}' },
          },
          {
            id: 'why',
            type: 'text',
            label: 'Qué falta',
            required: true,
            showIf: { question: 'checked', answers: ['no'] },
          },
        ],
      },
    ],
  },
}
const sent = (answers: Answers, then = form) => ({ form: then, answers })
const trip = sent({ kind: { option: 'trip' }, cost: 300, half: 150 })
const ofTeam = (...questions: Question[]): Form => ({
  ...form,
  team: { ...form.team!, blocks: [{ id: 'checks', questions }] },
})

describe('what the unit fills in', () => {
  test('is right in the format, and is the same when it is written and read again', () => {
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    expect(readForm(JSON.parse(writeForm(form)))).toEqual({ form })
    expect(writeForm(form).indexOf('"team"')).toBeGreaterThan(writeForm(form).indexOf('"pages"'))
  })

  test('is checked as the rest, with where each mistake is', () => {
    const wrong = {
      ...form,
      team: {
        id: 'team',
        title: '',
        goTo: 'aid',
        blocks: [
          {
            id: 'what',
            questions: [
              { id: 'kind', type: 'text', label: 'Otra' },
              { id: 'x', type: 'colour' },
            ],
          },
          { id: 'two', showIf: { question: 'cost', answers: [], min: 'a' }, questions: [] },
        ],
      },
    }
    const { mistakes } = readForm(wrong) as { mistakes: { path: string }[] }
    expect(mistakes.map(({ path }) => path)).toEqual(
      expect.arrayContaining(['team.goTo', 'team.blocks[0].questions[1].type']),
    )
    const repeated = ofTeam({ id: 'kind', type: 'text', label: 'Otra' })
    expect(readForm(repeated)).toEqual({
      mistakes: [
        {
          path: 'team.blocks[0].questions[0].id',
          code: 'repeated-id',
          detail: 'kind',
          other: 'pages[0].blocks[0].questions[0]',
        },
      ],
    })
  })

  test('needs questions with a name, of a type that the unit can answer', () => {
    expect(reviewForm(ofTeam())).toEqual([{ path: 'team', code: 'empty-team' }])
    expect(
      reviewForm(ofTeam(newQuestion('text'), { id: 'paper', type: 'file', label: 'El informe' })),
    ).toEqual([
      { path: 'team.blocks[0].questions[0].label', code: 'no-text' },
      { path: 'team.blocks[0].questions[1].type', code: 'not-for-team' },
    ])
  })

  test('can depend on what is answered, and not the other way round', () => {
    const upsideDown = change(form, 'cost', { showIf: { question: 'checked', answers: ['yes'] } })
    expect(reviewForm(upsideDown)).toEqual([
      { path: 'pages[0].blocks[0].questions[1].showIf', code: 'source-not-before', detail: 'checked' },
    ])
    const unknown = change(form, 'why', { showIf: { question: 'nobody', answers: ['yes'] } })
    expect(reviewForm(unknown)).toEqual([
      { path: 'team.blocks[0].questions[4].showIf', code: 'no-source', detail: 'nobody' },
    ])
  })

  test('is not in what who answers receives, nor in what is checked of it', () => {
    const english = translate(
      addLanguage(form, 'en'),
      'en',
      textsOf(form).find(({ text }) => text === 'Está todo')!,
      { text: 'It is all there' },
    )
    const offered = asOffered(english)
    expect(JSON.stringify(offered)).not.toMatch(/Está todo|It is all|granted|team/)
    expect(checkAnswers(form, { checked: true }).problems).toEqual([{ code: 'unknown-question' }])
    expect(questionsOf(seenWith(form, trip.answers).pages).map(({ id }) => id)).toEqual([
      'kind',
      'cost',
      'half',
    ])
  })

  test('nor in what is told of a questionnaire', () => {
    const quiz: Form = { ...change(form, 'kind', { points: 1, answerKey: { right: ['trip'] } }), quiz: true }
    const result = resultOf(quiz, trip.answers, 'everything')
    expect(result?.form).toBeDefined()
    expect(result?.form).not.toHaveProperty('team')
  })
})

describe('to fill it in', () => {
  test('only what is seen counts, with what was sent and what is being written', () => {
    expect(checkTeam(form, trip, { checked: true, nights: 2, granted: 200, why: 'Nada' })).toEqual({
      answers: { checked: true, nights: 2, granted: 200, left: 100 },
      problems: [],
    })
    const course = sent({ kind: { option: 'course' }, cost: 300 })
    expect(checkTeam(form, course, { nights: 2, granted: 200 }).answers).toEqual({ granted: 200, left: 100 })
  })

  test('it can be half done, and what is wrong is said', () => {
    expect(checkTeam(form, trip, { checked: false })).toEqual({
      answers: { checked: false, left: 300 },
      problems: [],
    })
    expect(checkTeam(form, trip, { granted: 2000, cost: 1 }).problems).toEqual([
      { code: 'unknown-question' },
      { question: 'granted', code: 'too-big', limit: 1000 },
    ])
  })

  test('what was sent is as it arrived, with the version that was answered', () => {
    // Now it is calculated in another way, and has another condition.
    const latest = change(change(form, 'half', { calculation: { formula: '{cost} * 10' } }), 'cost', {
      showIf: { question: 'kind', answers: ['course'] },
    })
    const withHalf: Form = {
      ...latest,
      team: {
        ...latest.team!,
        blocks: [
          {
            id: 'checks',
            questions: [
              { id: 'sum', type: 'number', label: 'Suma', calculation: { formula: '{half} + {cost}' } },
            ],
          },
        ],
      },
    }
    expect(checkTeam(withHalf, trip, {}).answers).toEqual({ sum: 450 })
  })

  test('a question that was not there when it was sent has no answer', () => {
    const before: Form = { ...form, pages: [{ id: 'aid', title: '', blocks: [] }] }
    expect(checkTeam(form, sent({}, before), { nights: 3, granted: 5 }).answers).toEqual({ granted: 5 })
  })

  test('the day is the one when it is filled in', () => {
    const dated = ofTeam(
      { id: 'on', type: 'date', label: 'Día', min: { today: true } },
      { id: 'late', type: 'date', label: 'Hoy', calculation: { formula: 'today()' } },
    )
    const today = onDay(dated, '2027-03-15')
    expect(checkTeam(today, trip, { on: '2027-03-14' }).problems).toEqual([
      { question: 'on', code: 'too-early', limit: '2027-03-15' },
    ])
    expect(checkTeam(today, trip, { on: '2027-03-15' }).answers).toEqual({
      on: '2027-03-15',
      late: '2027-03-15',
    })
    // Without it, as it was.
    expect(checkTeam(dated, trip, { late: '2027-01-01' }).answers).toEqual({ late: '2027-01-01' })
  })

  test('what is calculated changes with what is sent, and what people write does not', () => {
    const answers: Answers = { nights: 2, granted: 200, left: 100 }
    const cheaper = sent({ kind: { option: 'course' }, cost: 250 })
    expect(recalculateTeam(form, cheaper, answers)).toEqual({ nights: 2, granted: 200, left: 50 })
    expect(recalculateTeam(form, sent({}), answers)).toEqual({ nights: 2, granted: 200 })
  })
})

describe('to read it', () => {
  test('who has sent it reads only what is for them, when there is something', () => {
    const answers: Answers = { checked: true, granted: 200, left: 100 }
    expect(toldOf(form, trip, answers)).toEqual([{ question: granted, answer: 200 }])
    expect(toldOf(form, trip, { checked: true })).toEqual([])
    const hidden = change(form, 'granted', { showIf: { question: 'checked', answers: ['no'] } })
    expect(toldOf(hidden, trip, answers)).toEqual([])
  })

  test('what is no longer asked, or is of another type, is read with the question that it had', () => {
    const now = change(form, 'granted', { type: 'yes-no' } as never)
    const without = remove(now, 'checked')
    const filled = everyFilled([without, now, form], { granted: 200, checked: true, other: 1 })
    expect(filled.map(({ question, answer }) => [question.id, question.type, answer])).toEqual([
      ['checked', 'yes-no', true],
      ['granted', 'number', 200],
    ])
  })

  test('an answer over its limits is still read', () => {
    expect(everyFilled([form], { granted: 5000 })).toEqual([{ question: granted, answer: 5000 }])
  })
})

const statesOfWhy = (each: Form) => teamQuestionsOf(each).find(({ id }) => id === 'why')?.forStates

describe('in a request, what is for some states', () => {
  const decided = change(form, 'granted', { forStates: ['accepted'] })
  const asking = change(decided, 'why', { forStates: ['denied', 'reviewing'] })

  test('is needed to get to them, if it is seen', () => {
    expect(reviewForm(asking)).toEqual([])
    const missing = (answers: Answers, state: string) =>
      missingFor(asking, trip, answers, state).map(({ id }) => id)
    expect(missing({}, 'accepted')).toEqual(['granted'])
    expect(missing({ granted: 0 }, 'accepted')).toEqual([])
    // It is no longer an answer to it.
    expect(missing({ granted: 'nada' }, 'accepted')).toEqual(['granted'])
    expect(missing({}, 'denied')).toEqual([])
    expect(missing({ checked: false }, 'denied')).toEqual(['why'])
    expect(missing({ checked: false }, 'reviewing')).toEqual(['why'])
    expect(missing({ checked: false, why: 'El acta' }, 'denied')).toEqual([])
  })

  test('what is calculated is not needed: nobody fills it in', () => {
    const calculated = change(form, 'left', { forStates: ['accepted'] })
    expect(missingFor(calculated, trip, {}, 'accepted')).toEqual([])
  })

  test('is only read in them', () => {
    const answers: Answers = { granted: 200 }
    const read = (each: Form, state?: string) => toldOf(each, trip, answers, state).length
    expect(['received', 'reviewing', 'accepted', 'denied'].map((state) => read(decided, state))).toEqual([
      0, 0, 1, 0,
    ])
    expect(read(decided)).toBe(0)
    expect(read(change(form, 'granted', { forStates: [] }), 'received')).toBe(1)
    // Without states, there is nothing to wait for.
    expect(read({ ...decided, request: false })).toBe(1)
  })

  test('can only be for the ones in which somebody puts it', () => {
    for (const state of ['received', 'correcting', 'withdrawn', 'other']) {
      const wrong = change(form, 'granted', { forStates: ['accepted', state] })
      expect(reviewForm(wrong)).toEqual([
        { path: 'team.blocks[0].questions[2].forStates', code: 'no-state', detail: state },
      ])
      expect(reviewForm({ ...wrong, request: false })).toEqual([])
    }
  })

  test('without a state, it is not for it', () => {
    const own = addState(asking, 'denied', 'late')
    const late = change(own, 'why', { forStates: ['denied', 'late'] })
    expect(statesOfWhy(removeState(late, 'late'))).toEqual(['denied'])
    expect(statesOfWhy(removeState(late, 'denied'))).toEqual(['late'])
    // In the place of the last one there is the usual one, that is called the same inside.
    const usual = removeState(removeState(late, 'late'), 'denied')
    expect(statesOfWhy(usual)).toEqual(['denied'])
    const last = removeState(removeState(late, 'denied'), 'late')
    expect(teamQuestionsOf(last).find(({ id }) => id === 'why')).not.toHaveProperty('forStates')
    expect(reviewForm(last)).toEqual([])
  })
})

describe('to change it', () => {
  test('there is only one, that can be removed with everything', () => {
    const { team: _, ...plain } = form
    const added = addTeam(plain)
    expect(added.team?.blocks).toHaveLength(1)
    expect(addTeam(added)).toBe(added)
    expect(remove(added, added.team!.id)).toEqual(plain)
    expect(findPart(added, added.team!.id)).toMatchObject({ kind: 'team', index: 0, total: 1 })
  })

  test('its questions are changed as the others', () => {
    const block = form.team!.blocks[0]!.id
    const longer = addInside(form, block, { id: 'more', type: 'text', label: 'Más' })
    expect(teamQuestionsOf(longer).at(-1)?.id).toBe('more')
    const moved = move(addAfter(longer, 'checked', { id: 'first', type: 'text', label: 'Una' }), 'first', -1)
    expect(teamQuestionsOf(moved)[0]?.id).toBe('first')
    expect(teamQuestionsOf(duplicate(form, 'granted'))).toHaveLength(6)
    expect(teamQuestionsOf(change(form, 'granted', { told: undefined }))[2]).not.toHaveProperty('told')
    expect(questionsOf(moved.pages)).toEqual(questionsOf(form.pages))
    expect(teamQuestionsOf(remove(form, 'left')).map(({ id }) => id)).not.toContain('left')
  })

  test('it has its texts, its images and its translations', () => {
    const place = 'granted.label'
    expect(readText(form, place)).toMatchObject({ text: 'Importe concedido' })
    const written = writeText(form, place, { text: 'Lo que se paga' })
    expect(teamQuestionsOf(written)[2]?.label).toBe('Lo que se paga')
    const [, , ofUnit] = textsByPage(form)
    expect(ofUnit?.page).toBe(form.team)
    // Only what who has sent it reads.
    expect(ofUnit?.texts.map(({ text }) => text)).toEqual(['Importe concedido'])
    const untold = change(form, 'granted', { told: undefined })
    expect(textsByPage(untold)).toHaveLength(2)
    expect(progressOf(addLanguage(form, 'en'), 'en').total).toBe(textsToTranslate(untold).length + 1)
    const text = textsOf(form).find(({ key }) => key === place)!
    const english = translate(addLanguage(form, 'en'), 'en', text, { text: 'Amount' })
    expect(teamQuestionsOf(translated(english, 'en'))[2]?.label).toBe('Amount')
    const image = { sha256: 'a'.repeat(64), width: 10, height: 10, alt: 'Un sello' }
    expect(imagesOf(change(form, 'granted', { image }))).toEqual([
      { path: 'team.blocks[0].questions[2].image', image },
    ])
  })

  test('what two people do with it is put together', () => {
    const { team: _, ...plain } = form
    const one = addInside(addTeam(plain), addTeam(plain).team!.blocks[0]!.id, newQuestion('text'))
    expect(merge(plain, one, plain).form).toEqual(one)
    const added = addTeam(plain)
    const mine = { ...added, team: { ...added.team!, blocks: [{ id: 'mine', questions: [] }] } }
    const theirs = { ...added, team: { ...added.team!, blocks: [{ id: 'theirs', questions: [] }] } }
    const both = merge(plain, mine, theirs).form
    expect(both.team?.blocks.map(({ id }) => id).toSorted()).toEqual(['mine', 'theirs'])
    // One is for who answers and the other one is not: they are not put together.
    expect(both.pages).toEqual(plain.pages)
    const changed = merge(
      form,
      change(form, 'granted', { help: 'Sin decimales' }),
      change(form, 'nights', { label: 'Cuántas noches' }),
    )
    expect(changed.clashes).toEqual([])
    expect(teamQuestionsOf(changed.form).map(({ label }) => label)).toContain('Cuántas noches')
    expect(touchedIn(form, changed.form)).toEqual(['nights', 'granted'])
  })

  test('the two of them can be known to be different', () => {
    expect(compareForms(form, form).different).toEqual([])
    const { added, different } = compareForms(form, remove(form, 'left'))
    expect({ added, different }).toEqual({ added: [], different: ['team'] })
  })
})
