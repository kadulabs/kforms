import { checksOf, isSame, type Mark, type Option, type Page, type Question, runsOf } from '@kaduforms/core'

/** The part of the line that a question takes, in a wide window. In a narrower one, the styles give it more. */
export type Width = 'quarter' | 'half' | 'wide' | 'full'

/** How much room each option needs. */
export type OptionSize = 'short' | 'medium' | 'long' | 'images'

interface Shape {
  width: Width
  options?: OptionSize
  /** The title and the help fit on the same line. */
  isHelpBeside: boolean
}

const widths: Width[] = ['quarter', 'half', 'wide', 'full']
/** How many characters fit on one line, more or less: enough to choose a width, and nothing breaks if it is not right. */
const fits: Record<Width, number> = { quarter: 37, half: 76, wide: 116, full: 130 }

/** The one that asks for it does not choose it: it comes from the type of the question and from what it says. */
export function shapeOf(question: Question): Shape {
  const options =
    (question.type === 'choices' && !question.dropdown) || isRadio(question)
      ? hasImages(question)
        ? 'images'
        : sizeOf(longestOption(question))
      : undefined
  const title =
    seenLength(question.label, question.format?.label) + (question.required ? 2 : 0) + roomAtTheEnd(question)
  const help = question.help ? seenLength(question.help, question.format?.help) : 0
  const both = title + 1 + help

  let width = widthOf(question, options)
  if (question.video || question.documents) width = atLeast(width, 'half')
  if (question.format?.label?.some(({ ownLine }) => ownLine)) width = 'full'
  if (question.image) width = question.image.wide ? 'full' : atLeast(width, 'half')
  if (title > fits[width]) width = title <= fits.half ? 'half' : 'full'
  if (help > 0 && both > fits[width] && both <= fits.half) width = atLeast(width, 'half')
  const isHelpBeside = help > 0 && both <= fits[width] && !question.help?.includes('\n')
  return { width, ...(options && { options }), isHelpBeside }
}

function widthOf(question: Question, size: OptionSize | undefined): Width {
  switch (question.type) {
    case 'text':
      if (question.multiline) return 'full'
      return (question.maxLength ?? Infinity) <= 20 ? 'quarter' : 'half'
    case 'email':
    case 'web':
    case 'iban':
    case 'rating':
    case 'nps':
    case 'ranking':
    case 'file':
      return 'half'
    case 'number':
    case 'date':
    case 'time':
    case 'phone':
    case 'identity':
    case 'postcode':
    case 'yes-no':
      return 'quarter'
    case 'choice':
    case 'choices': {
      // What is chosen has to fit under it, one beside another.
      if (!size) return question.type === 'choice' && longestOption(question) <= 26 ? 'quarter' : 'half'
      const total = question.options.length
      // One beside another, as many as fit.
      if (size === 'images') return total <= 2 ? 'half' : total === 3 ? 'wide' : 'full'
      if (size !== 'short') return size === 'medium' ? 'wide' : 'full'
      // So that the lines of options are full: two by two, or three by three.
      if (total <= 2 || total === 4) return 'half'
      return total <= 6 ? 'wide' : 'full'
    }
    case 'matrix':
    case 'table':
    case 'schedule':
    case 'consent':
      return 'full'
  }
}

const isRadio = (question: Question) => question.type === 'choice' && !question.dropdown

/** Its options are not seen until somebody opens it. */
export const isClosed = (question: Question): boolean =>
  (question.type === 'choice' || question.type === 'choices') && Boolean(question.dropdown)

/** With more than these, nobody finds theirs at a glance. */
export const fewOptions = 12
/** There is a field to look for the options. The list of the browser is enough if they are only a few names. */
export const isSearched = (question: Question): boolean =>
  isClosed(question) &&
  (question.type === 'choices' ||
    ('options' in question &&
      (question.options.length > fewOptions ||
        question.options.some((option) => 'description' in option || 'format' in option))))

/** What is seen before choosing. In a list that is closed there is nowhere to see it. */
const hasImages = (question: Question) =>
  (question.type === 'choice' || question.type === 'choices') && question.options.some(({ image }) => image)

const fields = [
  'text',
  'number',
  'date',
  'time',
  'email',
  'phone',
  'web',
  'identity',
  'postcode',
  'iban',
  'consent',
]
/** It has several things to press, and not only a field. */
export const isGroup = (question: Question) => !fields.includes(question.type) && !isClosed(question)

const longestOption = (question: Question) =>
  'options' in question
    ? Math.max(
        0,
        ...question.options.map(
          ({ label, description, format, places }: Option) =>
            seenLength(label, format?.label) +
            (description === undefined ? 0 : 1 + seenLength(description, format?.description)) +
            (places === undefined ? 0 : roomForPlaces),
        ),
      )
    : 0

/** What is said after an option of how many places are left. */
const roomForPlaces = 20

/** The text of a formula is how it is read, that is much longer than what is seen. */
const seenLength = (text: string, marks: Mark[] | undefined) =>
  runsOf(text, marks).reduce(
    (total, run) =>
      total +
      (run.math?.replaceAll(/\\[a-z]+|[\s{}^_]+/gi, (part) => (part.startsWith('\\') ? '.' : '')) ?? run.text)
        .length,
    0,
  )

const sizeOf = (length: number): OptionSize => (length <= 30 ? 'short' : length <= 50 ? 'medium' : 'long')

/** What goes at the end of the title: how many characters are left, or the button to leave it without answer. */
function roomAtTheEnd(question: Question): number {
  if (question.type === 'text') return question.multiline && question.maxLength !== undefined ? 32 : 0
  return isClearable(question) ? 12 : 0
}

/** The browser has no way to leave without mark a group of this kind. */
export const isClearable = (question: Question) =>
  !question.required && (['yes-no', 'rating', 'nps', 'matrix'].includes(question.type) || isRadio(question))

const atLeast = (one: Width, other: Width) =>
  widths[Math.max(widths.indexOf(one), widths.indexOf(other))] as Width

/** Without anything at its side, or only the first one of its line. */
export type Line = 'own' | 'first'

/**
 * How the questions of a page are placed if some of them appear while it is being answered: what was already seen only goes
 * down. The one that makes them appear has its own line, and what appears goes under it. The ones that always appear
 * together are placed as any others, one beside another.
 */
export function linesOf({ blocks }: Page): ReadonlyMap<string, Line> {
  const inPage = new Set(blocks.flatMap(({ questions }) => questions.map(({ id }) => id)))
  const lines = new Map<string, Line>()
  for (const { questions } of blocks) {
    // With what was answered in another page, they are there from the beginning.
    const appearsWith = questions.map(({ showIf }) =>
      showIf && checksOf(showIf).some(({ question }) => inPage.has(question)) ? showIf : undefined,
    )
    questions.forEach(({ id }, index) => {
      const [before, own] = [appearsWith[index - 1], appearsWith[index]]
      if (own && !isSame(before, own)) lines.set(id, 'first')
      if (!own && before) lines.set(id, 'first')
    })
    for (const { question } of appearsWith.flatMap((showIf) => (showIf ? checksOf(showIf) : [])))
      if (questions.some(({ id }) => id === question)) lines.set(question, 'own')
  }
  return lines
}
