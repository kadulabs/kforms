import { type Form, questionsOf } from './form.ts'
import { requiredIfOf } from './questions/branches.ts'
import { calculationOf } from './questions/calculation.ts'
import type { Question } from './questions/index.ts'
import type { Option } from './questions/options.ts'
import { pointsOf, withoutQuiz } from './quiz.ts'
import { inItsLanguages, textsOf } from './translations.ts'
import { inOrder } from './write-form.ts'

/** What there is in a form that was not in another one. Something is the same one if it has the same identifier. */
export interface FormComparison {
  added: Question[]
  removed: Question[]
  changed: QuestionComparison[]
  /**
   * `card` is what the form says of itself; `parts`, its pages and its blocks without their questions; `languages`, the ones that
   * who answers can choose, and what the texts that were already there say in them; `quiz`, that it is a questionnaire or that it
   * is not any more; `request`, the same of a request; `states`, the names of the ones in which a request can be; `team`, what
   * the unit fills in; `letters`, what is written with each submission.
   */
  different: (
    'card' | 'quiz' | 'request' | 'states' | 'look' | 'languages' | 'parts' | 'order' | 'team' | 'letters'
  )[]
}

export interface QuestionComparison {
  before: Question
  after: Question
  addedOptions: Option[]
  removedOptions: Option[]
  /**
   * `help` is also the one that is closed; `options`, what the ones that stay say, or their order; `columns`, everything of the
   * ones of a table; `offered`, with which answers to another question; `calculation`, how it is calculated; `branches`, when it
   * appears and where it goes; `rest`, everything that the others are not.
   */
  different: (
    | 'label'
    | 'help'
    | 'format'
    | 'image'
    | 'video'
    | 'documents'
    | 'required'
    | 'options'
    | 'columns'
    | 'offered'
    | 'calculation'
    | 'points'
    | 'key'
    | 'branches'
    | 'rest'
  )[]
}

export function compareForms(one: Form, other: Form): FormComparison {
  // When it is a questionnaire only now, or only before, all its points are new or are not there: it is said once.
  const [before, after] = one.quiz && other.quiz ? [one, other] : [withoutQuiz(one), withoutQuiz(other)]
  const {
    pages: pagesBefore,
    team: teamBefore,
    look: lookBefore,
    translations: _before,
    request: _was,
    requestStates: statesBefore,
    letters: lettersBefore,
    ...cardBefore
  } = before
  const { pages, team, look, translations: _after, request: _is, requestStates, letters, ...card } = after
  const questions = matchById(questionsOf(pagesBefore), questionsOf(pages))
  return {
    added: questions.added,
    removed: questions.removed,
    changed: questions.kept
      .filter(([was, is]) => !isSame(was, is))
      .map(([was, is]) => compareQuestions(was, is)),
    different: namesOf({
      card: !isSame(cardBefore, card),
      quiz: !one.quiz !== !other.quiz,
      request: !one.request !== !other.request,
      states: Boolean(one.request && other.request) && !isSame(statesBefore ?? [], requestStates ?? []),
      look: !isSame(lookBefore ?? null, look ?? null),
      languages: !isSame(offeredOf(before, after), offeredOf(after, before)),
      parts: !isSame(partsOf(before), partsOf(after)),
      order: !isSame(placesOf(before, questions.removed), placesOf(after, questions.added)),
      team: !isSame(teamBefore ?? null, team ?? null),
      letters: !isSame(lettersBefore ?? [], letters ?? []),
    }),
  }
}

function compareQuestions(before: Question, after: Question): QuestionComparison {
  const options = matchById(optionsOf(before), optionsOf(after))
  const isHelpSame = before.help === after.help && before.moreHelp === after.moreHelp
  return {
    before,
    after,
    addedOptions: options.added,
    removedOptions: options.removed,
    different: namesOf({
      label: before.label !== after.label,
      help: !isHelpSame,
      // When the text is another one, its marks are too.
      format:
        before.label === after.label && isHelpSame && !isSame(before.format ?? null, after.format ?? null),
      image: !isSame(before.image ?? null, after.image ?? null),
      video: !isSame(before.video ?? null, after.video ?? null),
      documents: !isSame(before.documents ?? [], after.documents ?? []),
      required: !isSame(requiredOf(before), requiredOf(after)),
      options: !isSame(
        options.kept.map(([option]) => alone(option)),
        optionsOf(after)
          .filter((option) => !options.added.includes(option))
          .map(alone),
      ),
      offered: !isSame(
        [sourceOf(before), ...options.kept.map(([option]) => option.onlyWith ?? null)],
        [sourceOf(after), ...options.kept.map(([, option]) => option.onlyWith ?? null)],
      ),
      columns: !isSame(columnsOf(before), columnsOf(after)),
      points: pointsOf(before) !== pointsOf(after),
      key: !isSame(keyOf(before), keyOf(after)),
      calculation: formulaOf(before) !== formulaOf(after),
      branches: !isSame(branchesOf(before), branchesOf(after)),
      rest: !isSame(restOf(before), restOf(after)),
    }),
  }
}

/** What is said in each language of the texts that are also in the other form. */
function offeredOf(form: Form, other: Form) {
  const keys = new Set(textsOf(other).map(({ key }) => key))
  return Object.entries(inItsLanguages(form).translations ?? {}).map(([language, { texts }]) => [
    language,
    Object.entries(texts).filter(([key]) => keys.has(key)),
  ])
}

const optionsOf = (question: Question): Option[] => ('options' in question ? question.options : [])
const columnsOf = (question: Question) => (question.type === 'table' ? question.columns : null)
const formulaOf = (question: Question) => JSON.stringify(calculationOf(question))
const alone = (option: Option) => ({ ...option, onlyWith: undefined })
/** The question on which its options depend. */
const sourceOf = (question: Question) => ('optionsBy' in question && question.optionsBy) || null
/** Always, never, or with some answers. */
const requiredOf = (question: Question) => requiredIfOf(question) ?? question.required ?? false
const branchesOf = (question: Question) => [question.showIf ?? null, 'goTo' in question && question.goTo]
const keyOf = (question: Question) => ('answerKey' in question && question.answerKey) || null
const restOf = (question: Question) => ({
  ...question,
  label: '',
  help: undefined,
  moreHelp: undefined,
  format: undefined,
  image: undefined,
  video: undefined,
  documents: undefined,
  required: undefined,
  requiredIf: undefined,
  options: undefined,
  optionsBy: undefined,
  columns: undefined,
  calculation: undefined,
  points: undefined,
  answerKey: undefined,
  showIf: undefined,
  goTo: undefined,
})

const partsOf = ({ pages }: Form) =>
  pages.map((page) => ({ ...page, blocks: page.blocks.map((block) => ({ ...block, questions: undefined })) }))

/** In which block is each question, in order, without the ones that the other form does not have. */
const placesOf = ({ pages }: Form, others: Question[]) =>
  pages.flatMap(({ blocks }) =>
    blocks.flatMap(({ id, questions }) =>
      questions.filter((question) => !others.includes(question)).map((question) => [id, question.id]),
    ),
  )

/** `kept` has each one as it was and as it is, in the order in which they were. */
function matchById<Each extends { id: string }>(before: Each[], after: Each[]) {
  const [idsBefore, idsAfter] = [before, after].map((list) => new Map(list.map((each) => [each.id, each])))
  return {
    added: after.filter(({ id }) => !idsBefore!.has(id)),
    removed: before.filter(({ id }) => !idsAfter!.has(id)),
    kept: before.flatMap((each): [Each, Each][] => {
      const other = idsAfter!.get(each.id)
      return other ? [[each, other]] : []
    }),
  }
}

const isSame = (one: unknown, other: unknown) =>
  JSON.stringify(inOrder(one)) === JSON.stringify(inOrder(other))

const namesOf = <Name extends string>(facts: Record<Name, boolean>): Name[] =>
  (Object.keys(facts) as Name[]).filter((name) => facts[name])
