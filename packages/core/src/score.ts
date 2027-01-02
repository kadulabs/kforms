import { type Static, Type } from 'typebox'
import { type Answers, checkAnswer } from './answers.ts'
import { isAlwaysIn, isDecider, seenWith } from './branching.ts'
import { type Form, questionsOf, withoutTeam } from './form.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import { correctorOf, pointsOf, rounded, scoredIn, totalOf, withoutKey, withQuestions } from './quiz.ts'
import { inItsLanguages } from './translations.ts'

// The score of what somebody has answered to a questionnaire, and what it can be told of it.

export const Verdict = Type.Enum(['right', 'partly', 'wrong', 'blank', 'pending'], {
  description: 'With `pending`, a person has not read it yet',
})
export type Verdict = Static<typeof Verdict>

const points = Type.Number({ minimum: 0 })

/** Of a question that is worth points. */
export const QuestionScore = Type.Object({
  id: Type.String(),
  verdict: Verdict,
  /** Nothing while it is pending. */
  points: Type.Optional(points),
  /** The most that it can have. */
  of: points,
  parts: Type.Optional(
    Type.Record(Type.String(), Type.Boolean(), {
      description: 'Whether each one is right, by its row or its option. Only if it has several',
    }),
  ),
})
export type QuestionScore = Static<typeof QuestionScore>

export const Score = Type.Object({
  points,
  of: Type.Number({ description: 'The most that there can be in what is already corrected' }),
  pending: Type.Optional(
    Type.Object(
      { questions: Type.Integer({ minimum: 1 }), points },
      { description: 'What a person has to read' },
    ),
  ),
  questions: Type.Optional(
    Type.Array(QuestionScore, { description: 'In order. Nothing if it is only told how many points it has' }),
  ),
})
export type Score = Static<typeof Score>

/** What who answers is told of its score. */
export const Told = Type.Enum(['nothing', 'score', 'marks', 'everything'], {
  description:
    'Of a questionnaire, to who answers it: nothing, its points, also which ones are right, or also which one was the right answer and why',
})
export type Told = Static<typeof Told>

/** The points that a person has given, by question. They count instead of the ones that the answer has by itself. */
export type GivenPoints = Readonly<Record<string, number>>

/** Only of what it has been asked: with other answers, there can be other questions. */
export function scoreOf(
  form: Form,
  answers: Answers,
  given: GivenPoints = {},
): Score & { questions: QuestionScore[] } {
  if (scoredIn(form).length === 0) return { points: 0, of: 0, questions: [] }
  // Who corrects it is the same for everybody, also when nobody could choose the right one with what was answered before.
  const alone = new Set(
    questionsOf(form.pages)
      .filter((each) => correctorOf(each) === 'itself')
      .map(({ id }) => id),
  )
  const questions = scoredIn(seenWith(form, answers)).map((question) => {
    const mark = markOf(question, answers[question.id], alone.has(question.id))
    const instead = given[question.id]
    return instead === undefined ? mark : withPoints(mark, instead)
  })
  const isPending = ({ verdict }: QuestionScore) => verdict === 'pending'
  const sum = (some: QuestionScore[], name: 'points' | 'of') =>
    rounded(some.reduce((total, each) => total + (each[name] ?? 0), 0))
  const marked = questions.filter((each) => !isPending(each))
  const pending = questions.filter(isPending)
  return {
    points: sum(marked, 'points'),
    of: sum(marked, 'of'),
    ...(pending.length > 0 && { pending: { questions: pending.length, points: sum(pending, 'of') } }),
    questions,
  }
}

function markOf(question: Question, answer: Answer | undefined, isAlone: boolean): QuestionScore {
  const { id } = question
  const of = pointsOf(question)
  if (answer === undefined) return { id, verdict: 'blank', points: 0, of }
  const { scoring } = typeOf(question)
  if (!scoring || !isAlone) return { id, verdict: 'pending', of }
  const share = scoring.share(answer, question)
  const parts = scoring.parts?.(answer, question)
  return {
    id,
    verdict: share === 1 ? 'right' : share === 0 ? 'wrong' : 'partly',
    points: rounded(share * of),
    of,
    ...(parts && { parts }),
  }
}

/** With the points that a person gives. Nobody can have more than what the question is worth. What has not been answered stays so, unless it has some. */
export function withPoints(mark: QuestionScore, given: number): QuestionScore {
  const most = Math.min(given, mark.of)
  const verdict = most === mark.of ? 'right' : most > 0 ? 'partly' : 'wrong'
  return { ...mark, verdict: mark.verdict === 'blank' && most === 0 ? 'blank' : verdict, points: most }
}

/** What somebody can know of what it has sent. The form has what is said of its answers, and only that. */
export interface Result {
  score: Score
  form?: Form
}

/** Whether nobody has to correct anything of it. */
export const isCorrectedAlone = (form: Form, answers: Answers): boolean => !scoreOf(form, answers).pending

/** Nothing if it is not a questionnaire, or if nothing is told. */
export function resultOf(form: Form, answers: Answers, told: Told, given?: GivenPoints): Result | undefined {
  if (told === 'nothing') return undefined
  const { questions, ...score } = scoreOf(form, answers, given)
  if (questions.length === 0) return undefined
  if (told === 'score') return { score }
  const marked = new Map(questions.map((each) => [each.id, each]))
  const known = withQuestions(withoutTeam(form), (question) => {
    const { verdict } = marked.get(question.id) ?? {}
    // Until somebody has read it, nobody knows whether it is right.
    return verdict && verdict !== 'pending'
      ? withWhatIsTold(question, answers[question.id], told === 'everything')
      : withoutKey(question)
  })
  return { score: { ...score, questions }, form: inItsLanguages(known) }
}

/** What is said of only one answer. */
export interface Tried {
  mark: QuestionScore
  /** Only with its question, and everything that is said of it. */
  form: Form
}

/** Before sending it, to practise. Nothing if it cannot be known, or if it is not an answer yet. */
export function tryAnswer(form: Form, id: string, value: unknown): Tried | undefined {
  const question = scoredIn(form).find((each) => each.id === id)
  if (!question || correctorOf(question) !== 'itself') return undefined
  const { answer, problem } = checkAnswer(question, value)
  if (answer === undefined || problem) return undefined
  const { schemaVersion, language, title, translations } = form
  // Whether it is seen or required depends on others, that are not here.
  const { showIf: _showIf, requiredIf: _requiredIf, ...alone } = question
  const blocks = [{ id: 'block', questions: [alone] }]
  const found = resultOf(
    {
      schemaVersion,
      language,
      title,
      quiz: true,
      pages: [{ id: 'page', title: '', blocks }],
      ...(translations && { translations }),
    },
    { [id]: answer },
    'everything',
  )
  const [mark] = found?.score.questions ?? []
  return mark && found?.form && { mark, form: found.form }
}

/** The messages of what it has chosen, and nothing of what it could have chosen. */
function withWhatIsTold(question: Question, answer: Answer | undefined, isEverything: boolean): Question {
  // What to look at to correct it is only for who corrects it.
  const {
    messages = {},
    guide: _guide,
    ...key
  } = (('answerKey' in question && question.answerKey) || {}) as Key
  const chosen = answer === undefined ? [] : (typeOf(question).outcomes?.of(answer) ?? [])
  const said = Object.entries(messages).filter(([id]) => chosen.includes(id))
  const messagesOf = said.length > 0 && { messages: Object.fromEntries(said) }
  // Although there is nothing in its key, it says that the right answer can be known: the one of putting in order is its options.
  if (isEverything) return { ...question, answerKey: { ...key, ...messagesOf } } as Question
  return { ...withoutKey(question), ...(messagesOf && { answerKey: messagesOf }) } as Question
}
type Key = { messages?: Record<string, string>; guide?: string }

/** What is said of the score before answering. */
export const OfferedScore = Type.Object({
  total: Type.Optional(
    Type.Number({
      description: 'The most that somebody can have. Nothing if it depends on what is answered',
    }),
  ),
  told: Told,
  isLater: Type.Optional(
    Type.Boolean({ description: 'It is told when somebody publishes it, and not when it is sent' }),
  ),
  practice: Type.Optional(
    Type.Object(
      { byPerson: Type.Array(Type.String(), { description: 'The questions that cannot be checked' }) },
      { description: 'Each answer can be checked before sending them' },
    ),
  ),
})
export type OfferedScore = Static<typeof OfferedScore>

/** To practise, everything has to be told at once: it is what is read each time that an answer is checked. */
export function offeredScore(
  form: Form,
  told: Told,
  { isToldLater = false, isPractice = false }: { isToldLater?: boolean; isPractice?: boolean } = {},
): OfferedScore | undefined {
  const scored = scoredIn(form)
  if (scored.length === 0) return undefined
  const isLater = isToldLater && told !== 'nothing'
  const byPerson = scored.filter((question) => correctorOf(question) !== 'itself').map(({ id }) => id)
  return {
    ...(isAskedToAll(form, scored) && { total: totalOf(scored) }),
    told,
    ...(isLater && { isLater }),
    ...(isPractice && told === 'everything' && !isLater && { practice: { byPerson } }),
  }
}

/** Whether nobody can finish the form without having seen all of them. */
const isAskedToAll = ({ pages }: Form, questions: Question[]) =>
  !pages.some(({ goTo }) => goTo) &&
  !questionsOf(pages).some(isDecider) &&
  pages.every((page) =>
    questionsOf([page]).every(
      (question) => !questions.includes(question) || (!page.showIf && isAlwaysIn(page, question)),
    ),
  )
