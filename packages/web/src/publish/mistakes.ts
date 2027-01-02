import {
  type Block,
  type Form,
  languageName,
  type Letter,
  type Mistake,
  outcomesOf,
  type Page,
  type Question,
  questionsOf,
  reviewForm,
} from '@kaduforms/core'
import { conditionIn, placeOfCheck, problemInColumn } from '../edit/branches.ts'
import { faultText } from '../edit/formula-names.ts'
import { placeOfLanguage, placeOfLetter, theLook, theQuiz, theRequest } from '../edit/history.ts'
import { ids } from '../edit/ids.ts'
import { nameOf, nameOfLetter, nameOfPage } from '../edit/names.ts'
import { partAt } from '../edit/part-at.ts'
import { messages } from '../messages.ts'

const text = messages.publish.mistakes

/** Something that does not let anybody answer the form, for who writes it. */
export interface ToCorrect {
  what: string
  where: string
  /** The identifier of the page or the question. Without it, it is in the data of the form. */
  part?: string
  /** The identifier in the page of the field that has to be corrected. */
  field?: string
}

/** The names that the fields have in the editor. */
const fields: Record<string, string> = {
  title: ids.firstProperty,
  label: ids.firstProperty,
  min: 'min',
  minLength: 'min-length',
  minChoices: 'min-choices',
  'answerKey.right': ids.right,
  minRows: 'min-rows',
  earliest: 'earliest',
  'pattern.texts': ids.patternText(0),
}

/** What cannot be answered, because in this installation nothing can be attached. */
export const withFiles = (form: Form): ToCorrect[] =>
  form.pages.flatMap((page) =>
    questionsOf([page])
      .filter(({ type }) => type === 'file')
      .map((question) => ({
        what: text.ofQuestion['no-files'],
        where: whereInQuestion(page, question),
        part: question.id,
      })),
  )

/** The field where each one is corrected. */
const ofMedia = {
  'no-image-text': ids.imageText,
  'no-video': ids.videoAddress,
  'no-video-title': ids.videoTitle,
}
/** The field is another one in each document. */
const ofDocuments = ['no-document-title', 'too-many-documents'] as const

/** Of the one that does not say what it is, or of the last one, that is too many. */
function documentField({ documents = [] }: Pick<Block, 'documents'>, rest: string): string {
  const index = /^documents\[(\d+)\]/.exec(rest)?.[1]
  return ids.documentTitle((index === undefined ? documents.at(-1) : documents[Number(index)])!.id)
}

export const toCorrect = (form: Form): ToCorrect[] =>
  reviewForm(form).map((mistake) => {
    const { page, block, question, rest } = partAt(form, mistake.path)
    const { code } = mistake
    const letter = form.letters?.[Number(/^letters\[(\d+)\]/.exec(rest)?.[1])]
    if (letter) return ofLetter(letter, mistake)
    const inColumn = problemInColumn(form, code, question, rest)
    if (inColumn)
      return {
        what: inColumn.whole,
        where: whereInQuestion(page!, question!),
        part: question!.id,
        field: ids.formulaOf(inColumn.id),
      }
    if (page && code in text.ofBranches)
      return {
        what:
          (code === 'wrong-formula' && question && faultText(form, question)) ||
          text.ofBranches[code as keyof typeof text.ofBranches],
        where: whereInPage(form, page, block, question),
        part: (question ?? block ?? page).id,
        ...ofBranch(rest, question),
      }
    if (page && code in ofMedia)
      return {
        what: text.ofMedia[code as keyof typeof ofMedia],
        where: whereInPage(form, page, block, question),
        part: (question ?? block ?? page).id,
        field: ofMedia[code as keyof typeof ofMedia],
      }
    const ofDocument = ofDocuments.find((each) => each === code)
    if (ofDocument && page)
      return {
        what: text.ofMedia[ofDocument],
        where: whereInPage(form, page, block, question),
        part: (question ?? block!).id,
        field: documentField((question ?? block)!, rest),
      }
    if (code === 'empty-team')
      return { what: text.ofTeam.empty, where: messages.edit.untitled.team, part: page!.id }
    if (code === 'no-state')
      return {
        what: text.ofTeam.noState,
        where: whereInQuestion(page!, question!),
        part: question!.id,
        field: ids.forStates,
      }
    if (question) return ofQuestion(mistake, question, page!, rest)
    const field = fields[rest]
    if (block)
      return {
        what: text.ofNotice,
        where: whereInPage(form, page!, block),
        part: block.id,
        field: ids.firstProperty,
      }
    if (page)
      return {
        what: text.ofPage[rest === 'title' ? 'title' : 'empty'],
        where: whereIs(form, page),
        part: page.id,
        ...(field && { field }),
      }
    if (rest.startsWith('look.') && code === 'no-image-text')
      return {
        what: text.ofBanner,
        where: messages.edit.look.title,
        part: theLook,
        field: ofMedia[code],
      }
    if (code === 'no-points') return { ...text.ofQuiz, part: theQuiz, field: ids.firstProperty }
    if (code === 'quiz-and-request') return { ...text.ofRequest, part: theRequest, field: ids.firstProperty }
    const [, place] = /^requestStates\[(\d+)\]/.exec(rest) ?? []
    const state = form.requestStates?.[Number(place)]
    if (state)
      return {
        what: code === 'repeated-label' ? text.ofStates.repeated(state.label.trim()) : text.ofStates.blank,
        where: messages.edit.request.title,
        part: theRequest,
        field: ids.state(state.id),
      }
    if (rest === 'title') return { what: text.ofForm.title, where: messages.edit.formData, field: field! }
    return { what: text.ofForm.empty, where: text.wholeForm, part: form.pages[0]!.id }
  })

/** The field where each one is corrected. */
const ofLetters = {
  'no-text': ids.letterTitle,
  'empty-letter': ids.letterText,
  'unknown-datum': ids.letterText,
  'no-state': ids.forStates,
  'no-passage': ids.letterText,
}
function ofLetter(letter: Letter, { path, code, detail }: Mistake): ToCorrect {
  const where = text.ofLetters.letter(nameOfLetter(letter))
  if (code === 'other-passages')
    return {
      what: text.ofLetters[code](languageName(detail!)),
      where,
      part: placeOfLanguage(detail!),
      field: ids.translation(`letters.${letter.id}.text`),
    }
  if (path.includes('.showIf'))
    return {
      what: text.ofPassages[code as keyof typeof text.ofPassages],
      where,
      part: placeOfLetter(letter.id),
      field: ids.letterText,
    }
  const its = code as keyof typeof ofLetters
  return {
    what: text.ofLetters[its],
    where,
    part: placeOfLetter(letter.id),
    field: ofLetters[its],
  }
}

const whereIs = ({ pages, team }: Form, page: Page) =>
  page === team
    ? nameOf({ kind: 'team', part: team })
    : page.title.trim()
      ? text.page(page.title.trim())
      : text.pageNumber(pages.indexOf(page) + 1)

export function whereInPage(form: Form, page: Page, block?: Block, question?: Question) {
  if (question) return whereInQuestion(page, question)
  if (!block) return whereIs(form, page)
  const name = text.block(nameOf({ kind: 'block', part: block }))
  return page.title.trim() ? `${nameOfPage(page)}, ${name}` : name
}

const whereInQuestion = (page: Page, question: Question) => {
  const name = nameOf({ kind: 'question', part: question })
  return page.title.trim() ? text.inPage(nameOfPage(page), name) : `«${name}»`
}

/** The field that says with what it appears, where it goes, or what its limit is. */
function ofBranch(rest: string, question: Question | undefined): { field?: string } {
  const name = conditionIn(rest)
  if (name) return { field: ids.condition(placeOfCheck(rest), name) }
  if (rest === '') return {}
  if (rest.startsWith('calculation')) return { field: ids.formula }
  if (rest.startsWith('options')) return { field: ids.optionsBy }
  if (rest === 'min' || rest === 'max' || rest === 'notice') return { field: rest }
  if (!question) return { field: ids.end }
  const answer = /^goTo\.(.+)$/.exec(rest)?.[1] ?? outcomesOf(question)[0]?.id
  return answer === undefined ? {} : { field: ids.jump(answer) }
}

/** What is wrong in a column of a table, or in the options of one. */
function ofColumn(question: Table, { code }: Mistake, rest: string): Pick<ToCorrect, 'what' | 'field'> {
  const [, index, inside = ''] = /^columns\[(\d+)\]\.?(.*)$/.exec(rest) ?? []
  const column = question.columns[Number(index)]
  const words = text.ofColumns
  if (!column)
    return {
      what:
        code === 'no-columns'
          ? words.none
          : code === 'only-calculated'
            ? words.onlyCalculated
            : words.tooMany,
    }
  const name = column.label.trim()
  const place = ids.column(column.id)
  if (inside.startsWith('options')) {
    const option = 'options' in column && column.options[Number(/\[(\d+)\]/.exec(inside)?.[1])]
    return {
      what: words.options(name, code === 'repeated-label'),
      field: option ? ids.option(option.id) : place,
    }
  }
  if (code === 'greater-than') return { what: words.limits(name), field: `${place}-min` }
  return { what: code === 'repeated-label' ? words.repeated(name) : words.blank, field: place }
}
type Table = Extract<Question, { type: 'table' }>

/** What is wrong in the days that it offers, or in the ones that do not count. */
function ofSchedule(
  { daysOff = [] }: Extract<Question, { type: 'schedule' }>,
  { code }: Mistake,
  rest: string,
): Pick<ToCorrect, 'what' | 'field'> | undefined {
  const words = text.ofSchedule
  if (rest === 'days') return { what: words.noDays }
  const dayOff = daysOff[Number(/^daysOff\[(\d+)\]/.exec(rest)?.[1])]
  if (!dayOff) return undefined
  const field = ids.dayOff(dayOff.id)
  const name = dayOff.label.trim()
  if (code === 'no-text') return { what: words.blank, field }
  return { what: code === 'no-day' ? words.noDay(name) : words.backwards(name), field: `${field}-from` }
}

function ofQuestion(mistake: Mistake, question: Question, page: Page, rest: string): ToCorrect {
  const { code } = mistake
  if (question.type === 'table' && rest.startsWith('columns'))
    return {
      ...ofColumn(question, mistake, rest),
      where: whereInQuestion(page, question),
      part: question.id,
    }
  const ofDays = question.type === 'schedule' ? ofSchedule(question, mistake, rest) : undefined
  if (ofDays) return { ...ofDays, where: whereInQuestion(page, question), part: question.id }
  const [, list, index] = /^(options|rows)\[(\d+)\]/.exec(rest) ?? []
  const isRow = list === 'rows'
  const items = isRow
    ? 'rows' in question && question.rows
    : list === 'options' && 'options' in question && question.options
  const item = items ? items[Number(index)] : undefined
  const field = item ? (isRow ? ids.row : ids.option)(item.id) : fields[rest]
  const words = isRow || rest === 'rows' ? text.ofRows : text.ofOptions
  const what =
    code === 'greater-than' && ['date', 'time', 'schedule'].includes(question.type)
      ? text.ofQuestion[question.type === 'time' || rest === 'earliest' ? 'times' : 'dates']
      : code === 'no-options'
        ? words.none
        : code === 'no-text' && item
          ? words.blank
          : code === 'repeated-label'
            ? words.repeated(item?.label.trim() ?? '')
            : rest === 'pattern.texts'
              ? text.ofQuestion.pattern
              : text.ofQuestion[code as keyof typeof text.ofQuestion]
  return {
    what,
    where: whereInQuestion(page, question),
    part: question.id,
    ...(field && { field }),
  }
}
