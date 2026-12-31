import { type Form, type Mistake, type Page, type Question, reviewForm } from '@kforms/core'
import { ids } from '../edit/ids.ts'
import { nameOf, nameOfPage } from '../edit/names.ts'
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
}

export const toCorrect = (form: Form): ToCorrect[] =>
  reviewForm(form).map((mistake) => {
    // `pages[1].blocks[0].questions[2].options[1].label`
    const [, p, b, q, rest = ''] =
      /^(?:pages\[(\d+)\]\.?)?(?:blocks\[(\d+)\]\.?)?(?:questions\[(\d+)\]\.?)?(.*)$/.exec(mistake.path) ?? []
    const page = p === undefined ? undefined : form.pages[Number(p)]
    const question = q === undefined ? undefined : page?.blocks[Number(b)]?.questions[Number(q)]
    if (question) return ofQuestion(mistake, question, page!, rest)
    const field = fields[rest]
    if (page)
      return {
        what: text.ofPage[rest === 'title' ? 'title' : 'empty'],
        where: whereIs(form, page),
        part: page.id,
        ...(field && { field }),
      }
    if (rest === 'title') return { what: text.ofForm.title, where: messages.edit.formData, field: field! }
    return { what: text.ofForm.empty, where: text.wholeForm, part: form.pages[0]!.id }
  })

const whereIs = ({ pages }: Form, page: Page) =>
  page.title.trim() ? text.page(page.title.trim()) : text.pageNumber(pages.indexOf(page) + 1)

function ofQuestion({ code }: Mistake, question: Question, page: Page, rest: string): ToCorrect {
  const [, list, index] = /^(options|rows)\[(\d+)\]/.exec(rest) ?? []
  const isRow = list === 'rows'
  const items = isRow
    ? 'rows' in question && question.rows
    : list === 'options' && 'options' in question && question.options
  const item = items ? items[Number(index)] : undefined
  const field = item ? (isRow ? ids.row : ids.option)(item.id) : fields[rest]
  const words = isRow || rest === 'rows' ? text.ofRows : text.ofOptions
  const what =
    code === 'greater-than' && question.type === 'date'
      ? text.ofQuestion.dates
      : code === 'no-options'
        ? words.none
        : code === 'no-text' && item
          ? words.blank
          : code === 'repeated-label'
            ? words.repeated(item?.label.trim() ?? '')
            : text.ofQuestion[code as keyof typeof text.ofQuestion]
  const name = nameOf({ kind: 'question', part: question })
  return {
    what,
    where: page.title.trim() ? text.inPage(nameOfPage(page), name) : `«${name}»`,
    part: question.id,
    ...(field && { field }),
  }
}
