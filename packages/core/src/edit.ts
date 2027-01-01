import { jumpsOf, outcomesOf } from './branching.ts'
import { type Block, everyPage, type Form, inEveryPage, type Page, questionsOf } from './form.ts'
import type { Passage } from './letter.ts'
import type { FormLook } from './look.ts'
import { copyTranslations, idsIn, isOfPart, placesInside, removeTranslations } from './translate.ts'
import { withQuestionsOf } from './calculation/parse.ts'
import { withChecks } from './questions/branches.ts'
import { calculationOf } from './questions/calculation.ts'
import { isFromToday, withLimits } from './questions/limits.ts'
import type { Question } from './questions/index.ts'
import { newId } from './questions/id.ts'
import type { Option } from './questions/options.ts'

// How a form is changed. Each function returns another one, and the one that there was stays as it is: to undo is to go back
// to it.

/** What a form is made of. Each one is in a list, and its identifier says which one it is. */
export type Part = Page | Block | Question

/** Where something is, and between how many. */
export type Found = { index: number; total: number; page: Page } & (
  | { kind: 'page'; part: Page }
  /** What the unit fills in: there is only one. */
  | { kind: 'team'; part: Page }
  | { kind: 'block'; part: Block; block: Block }
  | { kind: 'question'; part: Question; block: Block }
)

export function findPart(form: Form, id: string): Found | undefined {
  const inList = <Each extends Part>(list: Each[]) => {
    const index = list.findIndex((each) => each.id === id)
    return index < 0 ? undefined : { part: list[index]!, index, total: list.length }
  }
  const found = inList(form.pages)
  if (found) return { kind: 'page', page: found.part, ...found }
  if (form.team?.id === id) return { kind: 'team', page: form.team, part: form.team, index: 0, total: 1 }
  for (const page of everyPage(form)) {
    const block = inList(page.blocks)
    if (block) return { kind: 'block', page, block: block.part, ...block }
    for (const each of page.blocks) {
      const question = inList(each.questions)
      if (question) return { kind: 'question', page, block: each, ...question }
    }
  }
  return undefined
}

/** `undefined` takes a property away: in a document, not to have it is not to say anything. */
type Changes<Each> = Each extends unknown
  ? { [Name in Exclude<keyof Each, 'id'>]?: Each[Name] | undefined }
  : never
export type PartChanges = Changes<Part>
export type FormChanges = Omit<Changes<Form>, 'schemaVersion' | 'pages' | 'team'>

export const changeForm = (form: Form, changes: FormChanges): Form => withChanges(form, changes)

/** Without anything left, the form has none. */
export type LookChanges = { [Name in keyof FormLook]?: FormLook[Name] | undefined }
export function changeLook(form: Form, changes: LookChanges): Form {
  const look = withChanges(form.look ?? {}, changes)
  return changeForm(form, { look: Object.keys(look).length > 0 ? look : undefined })
}

export function change(form: Form, id: string, changes: PartChanges): Form {
  const next = inItsList(form, id, (list, index) => list.with(index, withChanges(list[index]!, changes)))
  const question = questionsOf(everyPage(next)).find((each) => each.id === id)
  const before = questionsOf(everyPage(form)).find((each) => each.id === id)
  if (!question || !before) return next
  const answers = new Set(outcomesOf(question).map((outcome) => outcome.id))
  const gone = outcomesOf(before).filter((outcome) => !answers.has(outcome.id))
  const places = placesInside(before).filter((place) => !placesInside(question).includes(place))
  if (places.length === 0) return next
  const kept = removeTranslations(next, (key) =>
    places.some((place) => key === place || key.startsWith(`${place}.`)),
  )
  const tidy = inItsList(kept, id, (list, index) => list.with(index, withTidyKey(list[index] as Question)))
  return gone.length > 0 ? withoutAnswers(tidy, id, new Set(gone.map((outcome) => outcome.id))) : tidy
}

/** What was said of an option or a row that is not there any more goes away with it. */
function withTidyKey(question: Question): Question {
  if (!('answerKey' in question) || !question.answerKey) return question
  const options = new Set('options' in question ? question.options.map(({ id }) => id) : [])
  if (question.type === 'choice' || question.type === 'choices') {
    const { right, messages } = question.answerKey!
    return withKey(question, {
      ...(right && { right: right.filter((option) => options.has(option)) }),
      ...(messages && { messages: only(messages, (option) => options.has(option)) }),
    })
  }
  if (question.type !== 'matrix' || !question.answerKey!.right) return question
  const rows = new Set(question.rows.map(({ id }) => id))
  return withKey(question, {
    right: only(question.answerKey!.right, (row, option) => rows.has(row) && options.has(option)),
  })
}

function only(from: Record<string, string>, isThere: (name: string, value: string) => boolean) {
  const entries = Object.entries(from).filter(([name, value]) => isThere(name, value))
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

/** An answer that goes away takes its jump with it, and nothing appears with it any more. */
function withoutAnswers(form: Form, id: string, gone: Set<string>): Form {
  const without = <Each extends Part | Passage>(part: Each): Each =>
    withChecks(part, (check) =>
      check.question === id && check.answers
        ? { ...check, answers: check.answers.filter((each) => !gone.has(each)) }
        : check,
    )
  const ofQuestion = (question: Question): Question => {
    if (question.id !== id)
      return without(
        withSource(question, (source, options) => ({
          optionsBy: source,
          options:
            source === id
              ? options.map((option) =>
                  option.onlyWith
                    ? { ...option, onlyWith: option.onlyWith.filter((answer) => !gone.has(answer)) }
                    : option,
                )
              : options,
        })),
      )
    const goTo = [...jumpsOf(question)].filter(([answer]) => !gone.has(answer))
    return withChanges(question, { goTo: goTo.length > 0 ? Object.fromEntries(goTo) : undefined })
  }
  const letters = form.letters?.map((letter) =>
    letter.passages ? { ...letter, passages: letter.passages.map(without) } : letter,
  )
  return inEveryPage(letters ? { ...form, letters } : form, (page) => ({
    ...without(page),
    blocks: page.blocks.map((block) => ({
      ...without(block),
      questions: block.questions.map(ofQuestion),
    })),
  }))
}

/** The same question, with another source of its options, if they depend on one. */
const withSource = (
  question: Question,
  sourceFor: (source: string, options: Option[]) => { optionsBy: string; options?: Option[] },
): Question =>
  'optionsBy' in question && question.optionsBy
    ? { ...question, ...sourceFor(question.optionsBy, question.options) }
    : question

/** The same question, calculated with others. In a table, the columns of a row are not questions: they stay as they are. */
function withSources(question: Question, sourceFor: (source: string) => string): Question {
  const write = <Each extends object>(each: Each, ofRow: string[] = []): Each => {
    const calculation = calculationOf(each)
    if (!calculation) return each
    const formula = withQuestionsOf(calculation.formula, (source) =>
      ofRow.includes(source) ? source : sourceFor(source),
    )
    return { ...each, calculation: { ...calculation, formula } }
  }
  if (question.type !== 'table') return write(question)
  const ofRow = question.columns.map(({ id }) => id)
  return { ...question, columns: question.columns.map((column) => write(column, ofRow)) }
}

/** What each type can say of its right answer. */
type AnswerKey = Extract<Question, { answerKey?: unknown }>['answerKey']
type EachKey<Key> = Key extends object ? { [Name in keyof Key]?: Key[Name] | undefined } : never
export type KeyChanges = EachKey<NonNullable<AnswerKey>>
/** What is said of the right answer of a question. */
export const changeKey = (form: Form, id: string, changes: KeyChanges): Form =>
  inItsList(form, id, (list, index) => list.with(index, withKey(list[index] as Question, changes)))

/** Without anything left, the question has none. */
function withKey(question: Question, changes: object): Question {
  const answerKey = withChanges(('answerKey' in question && question.answerKey) || {}, changes)
  return withChanges(question, { answerKey: Object.keys(answerKey).length > 0 ? answerKey : undefined })
}

const withChanges = <Each extends object>(each: Each, changes: object): Each =>
  Object.fromEntries(
    Object.entries({ ...each, ...changes }).filter(([, value]) => value !== undefined),
  ) as Each

/** A page after a page, a block after a block, or a question after a question. */
export const addAfter = (form: Form, id: string, part: Part): Form =>
  inItsList(form, id, (list, index) => list.toSpliced(index + 1, 0, part))

/** At the end: a block of a page, or a question of a block. */
export const addInside = (form: Form, id: string, part: Block | Question): Form =>
  inItsList(form, id, (list, index) => {
    const outer = list[index]!
    if ('blocks' in outer) return list.with(index, { ...outer, blocks: [...outer.blocks, part as Block] })
    if ('questions' in outer)
      return list.with(index, { ...outer, questions: [...outer.questions, part as Question] })
    return list
  })

/** The copy goes after it. */
export function duplicate(form: Form, id: string): Form {
  const copies = new Map<string, string>()
  const next = inItsList(form, id, (list, index) =>
    list.toSpliced(index + 1, 0, copyOf(list[index]!, copies)),
  )
  return copyTranslations(next, copies)
}

/**
 * What it has inside too. The identifiers of the options only have to be different in their question. What depends on a
 * question that is also copied depends on the copy. `copies` receives the identifier of the copy of each part.
 */
function copyOf(part: Part, copies: Map<string, string>): Part {
  const idOf = (kind: 'p' | 'b' | 'q', { id }: Part) => {
    const copy = newId(kind)
    copies.set(id, copy)
    return copy
  }
  const newOf = <Each extends { question: string }>(each: Each): Each => ({
    ...each,
    question: copies.get(each.question) ?? each.question,
  })
  const ofQuestion = (question: Question): Question =>
    withLimits(
      withCondition(
        withSources(
          withSource({ ...question, id: idOf('q', question) }, (source) => ({
            optionsBy: copies.get(source) ?? source,
          })),
          (source) => copies.get(source) ?? source,
        ),
      ),
      (from) => (isFromToday(from) ? from : newOf(from)),
    )
  const ofBlock = (block: Block): Block => ({
    ...withCondition(block),
    id: idOf('b', block),
    questions: block.questions.map(ofQuestion),
  })
  const withCondition = <Each extends Part>(each: Each): Each => withChecks(each, newOf)
  if ('blocks' in part) return { ...part, id: idOf('p', part), blocks: part.blocks.map(ofBlock) }
  // In a page only one question decides where to go, and it is already there.
  if ('questions' in part) return withoutJumps(ofBlock(part))
  return withoutJump(ofQuestion(part))
}

const withoutJumps = (block: Block): Block => ({ ...block, questions: block.questions.map(withoutJump) })
const withoutJump = (question: Question): Question => withChanges(question, { goTo: undefined })

/** One place before or after, in the same list. */
export const move = (form: Form, id: string, by: -1 | 1): Form =>
  inItsList(form, id, (list, index) => {
    const other = list[index + by]
    return other ? list.with(index + by, list[index]!).with(index, other) : list
  })

/** To the end of another page, or of another block. */
export function moveInside(form: Form, id: string, into: string): Form {
  const found = findPart(form, id)
  return !found || found.kind === 'page' || found.kind === 'team'
    ? form
    : addInside(without(form, id), into, found.part)
}

/** There is always a page. What the unit fills in can be not there. */
export function remove(form: Form, id: string): Form {
  const found = findPart(form, id)
  return !found || (found.kind === 'page' && found.total === 1)
    ? form
    : removeTranslations(without(form, id), isOfPart(idsIn(found.part)))
}
const without = (form: Form, id: string): Form =>
  inItsList(form, id, (list, index) => list.toSpliced(index, 1))

/** Change the list where something is: the pages, the blocks of a page or the questions of a block. */
function inItsList(form: Form, id: string, next: (list: Part[], index: number) => Part[]): Form {
  const changed = <Each extends Part>(list: Each[]): Each[] | undefined => {
    const index = list.findIndex((each) => each.id === id)
    return index < 0 ? undefined : (next(list, index) as Each[])
  }
  const inPage = (page: Page): Page => ({
    ...page,
    blocks:
      changed(page.blocks) ??
      page.blocks.map((block) => ({ ...block, questions: changed(block.questions) ?? block.questions })),
  })
  const pages = changed(form.pages)
  if (pages) return { ...form, pages }
  const own = form.team && changed([form.team])
  if (!own) return inEveryPage(form, inPage)
  const [team] = own
  const { team: _, ...rest } = form
  return { ...rest, ...(team && { team }) }
}
