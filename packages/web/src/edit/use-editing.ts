import {
  addAfter,
  addInside,
  addLanguage,
  addLetter,
  addReceipt,
  addTeam,
  canScore,
  change,
  changeForm,
  changeKey,
  changeLetter,
  changeLook,
  confirmTranslation,
  duplicate,
  findPart,
  type Form,
  type FormChanges,
  type FormText,
  type KeyChanges,
  languageName,
  type Letter,
  type LookChanges,
  move,
  moveInside,
  newBlock,
  newPage,
  newQuestion,
  offerLanguage,
  type Page,
  type Part,
  pointsOf,
  type PartChanges,
  putBack,
  questionsOf,
  remove,
  removeLanguage,
  removeLetter,
  type Said,
  scoredIn,
  totalOf,
  translate,
  writeText,
  type Written,
} from '@kaduforms/core'
import { useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import type { NewQuestion } from './add-menu.tsx'
import { branchProblems } from './branches.ts'
import { edit, placeOfLanguage, placeOfLetter, startEditing, theLanguages, theLetters } from './history.ts'
import { ids } from './ids.ts'
import { nameOf, nameOfLetter } from './names.ts'
import type { FieldPlace } from './text-places.ts'

const text = messages.edit

/** Where somebody comes to: a part of the form, and the identifier in the page of one of its fields. */
export interface Destination {
  part?: string
  field?: string
}

/** The form that is being changed, and everything that can be done with it. */
export function useEditing(start: Form, to: Destination = {}) {
  const [state, dispatch] = useReducer(edit, start, (form) => startEditing(form, to.part))
  const { form, selected } = state
  const [notice, setNotice] = useState({ text: '', number: 0 })
  const say = (next: string) => setNotice(({ number }) => ({ text: next, number: number + 1 }))

  /** What had the focus may not be there any more. */
  const focusNext = useRef(to.field)
  useLayoutEffect(() => {
    if (focusNext.current === undefined) return
    const target = document.getElementById(focusNext.current)
    const fold = target?.closest('details')
    if (fold) fold.open = true
    target?.focus()
    focusNext.current = undefined
  })
  /** Something is chosen in another place, and it may be out of sight. */
  useLayoutEffect(() => {
    if (selected === undefined) return
    const pick = document.getElementById(ids.pick(selected))
    pick?.closest('.slot, .block, .pickable--page')?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  const add = (next: Form, part: Part) => {
    focusNext.current = ids.firstProperty
    dispatch({ type: 'change', form: next, select: part.id })
  }
  const problems = useMemo(() => branchProblems(form), [form])
  return {
    state,
    notice,
    problems,
    select: (part: string | undefined) => dispatch({ type: 'select', part }),
    /** From another part of the editor, that then has what it says of this one. */
    show(part: string) {
      // What is of the whole form has nothing that is pressed to choose it.
      focusNext.current = part.startsWith('/') ? ids.form : ids.pick(part)
      dispatch({ type: 'select', part })
    },
    /** Where a text is written. */
    goTo({ part, field }: FieldPlace) {
      focusNext.current = field
      dispatch({ type: 'select', part })
    },
    /** What others have done. */
    receive(from: Form, next: Form) {
      // The field where somebody was goes away with what it was of.
      const isGone = selected !== undefined && findPart(from, selected) && !findPart(next, selected)
      if (isGone && document.getElementById(ids.properties)?.contains(document.activeElement))
        focusNext.current = ids.form
      dispatch({ type: 'receive', from, form: next })
    },
    /** Something that another person has removed. `before` still had it. */
    putBack(before: Form, id: string) {
      focusNext.current = ids.pick(id)
      dispatch({ type: 'change', form: putBack(form, before, id), select: id })
      say(text.together.recovered)
    },
    /** `place` is as `core` says it. */
    writeText(place: string, written: Written) {
      dispatch({ type: 'change', form: writeText(form, place, written) })
    },
    undo() {
      dispatch({ type: 'undo' })
      say(text.undone)
    },
    redo() {
      dispatch({ type: 'redo' })
      say(text.redone)
    },
    /** In a field, that is `field`: what is written there without a pause is undone at once. */
    writeForm: (changes: FormChanges, field?: string) =>
      dispatch({ type: 'change', form: changeForm(form, changes), field }),
    /** The same, with a form in which the states of a request have been changed. */
    writeStates: (next: Form, field?: string) =>
      dispatch({ type: 'change', form: next, field: field && `state ${field}` }),
    /** A blank one, or one that was already written, with what is said of it. */
    addLetter(letter?: Partial<Letter>, said?: string) {
      const next = addLetter(form, undefined, letter)
      focusNext.current = letter ? ids.letterText : ids.letterTitle
      dispatch({ type: 'change', form: next, select: placeOfLetter(next.letters!.at(-1)!.id) })
      if (said) say(said)
    },
    addReceipt(isNamed: boolean) {
      const next = addReceipt(form, isNamed)
      focusNext.current = ids.letterText
      dispatch({ type: 'change', form: next, select: placeOfLetter(next.letters!.at(-1)!.id) })
    },
    writeLetter: (
      id: string,
      changes: { [Name in keyof Letter]?: Letter[Name] | undefined },
      field?: string,
    ) =>
      dispatch({
        type: 'change',
        form: changeLetter(form, id, changes),
        field: field && `letter ${id} ${field}`,
      }),
    removeLetter(id: string) {
      const letter = form.letters!.find((each) => each.id === id)!
      focusNext.current = ids.form
      dispatch({ type: 'change', form: removeLetter(form, id), select: theLetters })
      say(text.letters.removed(nameOfLetter(letter)))
    },
    /** Without anything, the one of the university again. */
    writeLook: (changes: LookChanges | undefined, field?: string) =>
      dispatch({
        type: 'change',
        form: changes ? changeLook(form, changes) : changeForm(form, { look: undefined }),
        field: field && `look ${field}`,
      }),
    write: (part: string, changes: PartChanges, field?: string) =>
      dispatch({
        type: 'change',
        form: change(form, part, changes),
        field: field && `${part} ${field}`,
      }),
    /** What is said of the right answer of a question. */
    writeKey: (question: string, changes: KeyChanges, field?: string, others: PartChanges = {}) =>
      dispatch({
        type: 'change',
        form: changeKey(change(form, question, others), question, changes),
        field: field && `${question} key ${field}`,
      }),
    /** To begin a questionnaire: one point to each question that can have it, and has none. */
    giveAPoint() {
      const next = questionsOf(form.pages)
        .filter((question) => canScore(question) && pointsOf(question) === 0)
        .reduce((so, { id }) => change(so, id, { points: 1 }), form)
      dispatch({ type: 'change', form: next })
      say(text.quiz.given(totalOf(scoredIn(next))))
    },
    addLanguage(language: string) {
      focusNext.current = ids.form
      dispatch({
        type: 'change',
        form: addLanguage(form, language),
        select: placeOfLanguage(language),
      })
      say(text.languages.added(languageName(language)))
    },
    removeLanguage(language: string) {
      focusNext.current = ids.form
      dispatch({ type: 'change', form: removeLanguage(form, language), select: theLanguages })
      say(text.languages.removed(languageName(language)))
    },
    offerLanguage: (language: string, isOffered: boolean) =>
      dispatch({ type: 'change', form: offerLanguage(form, language, isOffered) }),
    /** With what is written in its field, that is undone as in any other. */
    translate: (language: string, one: FormText, said: Said) =>
      dispatch({
        type: 'change',
        form: translate(form, language, one, said),
        field: `${language} ${one.key}`,
      }),
    confirmTranslation(language: string, one: FormText) {
      focusNext.current = ids.translation(one.key)
      dispatch({ type: 'change', form: confirmTranslation(form, language, one) })
      say(text.languages.confirmed)
    },
    say,
    /** For something that takes a while to arrive: it is written in what there is then. */
    update: (next: (form: Form) => Form) => dispatch({ type: 'update', next }),
    addQuestion(type: NewQuestion, place: { after: string } | { inside: string }) {
      const question =
        type === 'calculation'
          ? { ...newQuestion('number'), calculation: { formula: '' }, decimals: 2 }
          : newQuestion(type)
      add(
        'after' in place ? addAfter(form, place.after, question) : addInside(form, place.inside, question),
        question,
      )
    },
    addBlock(page: Page) {
      const block = newBlock()
      add(addInside(form, page.id, block), block)
    },
    addPage() {
      const page = newPage()
      add(addAfter(form, form.pages.at(-1)!.id, page), page)
    },
    /** What the unit fills in. */
    addTeam() {
      const next = addTeam(form)
      add(next, next.team!)
    },
    move(id: string, by: -1 | 1) {
      const next = move(form, id, by)
      const found = findPart(next, id)!
      dispatch({ type: 'change', form: next })
      say(text.done.moved(nameOf(found), found.index + 1, found.total))
    },
    moveInside(id: string, into: string) {
      dispatch({ type: 'change', form: moveInside(form, id, into) })
      say(text.done.movedInto(nameOf(findPart(form, id)!), nameOf(findPart(form, into)!)))
    },
    duplicate(id: string) {
      const next = duplicate(form, id)
      const found = findPart(form, id)!
      const copy = listOf(next, id)[found.index + 1]!
      focusNext.current = (found.kind === 'question' ? ids.pick : ids.outline)(copy.id)
      dispatch({ type: 'change', form: next, select: copy.id })
      say(text.done.duplicated(nameOf(found)))
    },
    remove(id: string) {
      const found = findPart(form, id)!
      const list = listOf(form, id)
      const outer = found.kind === 'question' ? found.block : found.page
      const { id: next } = list[found.index + 1] ?? list[found.index - 1] ?? outer
      focusNext.current = (found.kind === 'question' ? ids.pick : ids.outline)(next)
      dispatch({ type: 'change', form: remove(form, id), select: next })
      say(text.done.removed(nameOf(found)))
    },
  }
}
export type Editor = ReturnType<typeof useEditing>

/** What is beside something: the other pages, blocks or questions of its list. */
function listOf(form: Form, id: string): Part[] {
  const found = findPart(form, id)!
  if (found.kind === 'page') return form.pages
  // After it, the last page is seen.
  if (found.kind === 'team') return [found.part, form.pages.at(-1)!]
  return found.kind === 'block' ? found.page.blocks : found.block.questions
}
