import { type Static, Type } from 'typebox'
import { type Block, type Form, type Page, withoutTeam } from './form.ts'
import { languagePattern, ownLanguageName } from './languages.ts'
import { readEmail } from './questions/email.ts'
import { LetterMark, type Mark } from './questions/format.ts'
import { withoutKeys } from './quiz.ts'
import type { Question } from './questions/index.ts'
import type { TableColumn } from './questions/table.ts'

// The texts of a form in other languages. They are apart: a form says everything without them, and what does not know about
// languages has it in the one in which it was written.

const strict = { additionalProperties: false }

export const Translation = Type.Object(
  {
    text: Type.String({ minLength: 1, maxLength: 10_000 }),
    /** How it is seen, as in `format`. The one of the original is for its own words. What only a letter has, only in a letter. */
    format: Type.Optional(Type.Array(LetterMark)),
    /** What the original said when it was translated. If it says something else now, somebody has to look at it again. */
    from: Type.Optional(Type.String({ maxLength: 10_000 })),
  },
  strict,
)
export type Translation = Static<typeof Translation>

export const InLanguage = Type.Object(
  {
    /** Who answers can choose it. Until then, it is only being written. */
    offered: Type.Optional(Type.Boolean()),
    /** By where each text is, such as `title`, `people.help` or `items.options.camera.label`. */
    texts: Type.Unsafe<Record<string, Translation>>(
      Type.Record(Type.String({ pattern: `^[A-Za-z0-9.-]{1,300}$` }), Translation, strict),
    ),
  },
  strict,
)
export type InLanguage = Static<typeof InLanguage>

export const Translations = Type.Unsafe<Record<string, InLanguage>>(
  Type.Record(Type.String({ pattern: languagePattern }), InLanguage, strict),
)
export type Translations = Static<typeof Translations>

/** What each text is, for who translates it. `detail` is the description of an option. */
export type TextKind =
  | 'title'
  | 'summary'
  | 'description'
  | 'audience'
  | 'responsible'
  | 'contact'
  | 'purpose'
  | 'retention'
  | 'state'
  | 'letter'
  | 'letterText'
  | 'meaning'
  | 'banner'
  | 'logo'
  | 'page'
  | 'block'
  | 'question'
  | 'help'
  | 'moreHelp'
  | 'image'
  | 'video'
  | 'transcript'
  | 'document'
  | 'option'
  | 'detail'
  | 'row'
  | 'column'
  | 'dayOff'
  | 'rowName'
  | 'low'
  | 'high'
  | 'unit'
  | 'message'
  | 'said'
  | 'explanation'

/** A text that can be in several languages. A blank one is not here. */
export interface FormText {
  key: string
  kind: TextKind
  text: string
  marks?: Mark[] | undefined
  /** The format that it can have: also in several lines, in one, or only what an option can. Nothing if it is always plain. */
  format?: 'lines' | 'line' | 'option' | undefined
}

/** What has texts: a whole form, or only what is said of it before its questions. */
export type Translatable = Pick<Form, 'language' | 'title'> & Partial<Form>

type Says = { text: string; marks?: Mark[] | undefined }
/** What takes the place of a text. Nothing, to leave it as it is. */
type Change = (text: FormText) => Says | undefined
type Texts = Record<string, Pick<FormText, 'kind' | 'format'>>

const description = { kind: 'description', format: 'lines' } as const
const ofForm: Texts = {
  title: { kind: 'title' },
  summary: { kind: 'summary' },
  description,
  audience: { kind: 'audience' },
  responsible: { kind: 'responsible' },
  contact: { kind: 'contact' },
  purpose: { kind: 'purpose' },
  retention: { kind: 'retention' },
}
const ofState: Texts = { label: { kind: 'state' }, meaning: { kind: 'meaning' } }
const ofLetter: Texts = { title: { kind: 'letter' }, text: { kind: 'letterText', format: 'lines' } }
const moreHelp = { kind: 'moreHelp', format: 'lines' } as const
const ofPage: Texts = { title: { kind: 'page' }, description, moreHelp }
const ofBlock: Texts = { title: { kind: 'block' }, description, moreHelp }
const ofQuestion: Texts = {
  label: { kind: 'question', format: 'line' },
  help: { kind: 'help', format: 'lines' },
  moreHelp,
}
const ofEnds: Texts = {
  lowLabel: { kind: 'low' },
  highLabel: { kind: 'high' },
  unit: { kind: 'unit' },
  rowName: { kind: 'rowName' },
}
const ofLimits: Texts = { message: { kind: 'message' } }
const ofOption: Texts = {
  label: { kind: 'option', format: 'option' },
  description: { kind: 'detail', format: 'option' },
}
const ofPlainOption: Texts = { label: { kind: 'option' } }
const ofRow: Texts = { label: { kind: 'row' } }
const ofDayOff: Texts = { label: { kind: 'dayOff' } }
const ofColumn: Texts = { label: { kind: 'column' }, unit: { kind: 'unit' } }
const ofKey: Texts = { explanation: { kind: 'explanation', format: 'lines' } }
const ofDocument: Texts = { title: { kind: 'document' } }
const ofVideo: Texts = { title: { kind: 'video' }, transcript: { kind: 'transcript' } }

/** All of them pass through here, in the order in which they are read. It returns the same thing with what `change` says. */
function withTexts<Each extends Translatable>(form: Each, change: Change): Each {
  const { look, pages, team, request, requestStates, letters } = form
  const next = inPart(contactOf(form) ? form : { ...form, contact: undefined }, '', ofForm, change)
  return {
    ...next,
    ...(form.contact !== undefined && { contact: next.contact ?? form.contact }),
    ...(look && {
      look: {
        ...look,
        ...(look.banner && { banner: inImage(look.banner, 'look.banner', 'banner', change) }),
        ...(look.logo && { logo: inImage(look.logo, 'look.logo', 'logo', change) }),
      },
    }),
    ...(request &&
      requestStates && {
        requestStates: requestStates.map((state) =>
          inPart(state, `requestStates.${state.id}.`, ofState, change),
        ),
      }),
    ...(pages && { pages: pages.map((page) => inPage(page, form.quiz ?? false, change)) }),
    ...(team && { team: inPage(team, false, change) }),
    ...(letters && {
      letters: letters.map((letter) => inPart(letter, `letters.${letter.id}.`, ofLetter, change)),
    }),
  }
}

/** An address of mail is the same one in all the languages. */
const contactOf = ({ contact }: Translatable) => contact !== undefined && !readEmail(contact)

const inPage = (page: Page, isQuiz: boolean, change: Change): Page => ({
  ...inPart(page, `${page.id}.`, ofPage, change),
  blocks: page.blocks.map((block) => inBlock(block, isQuiz, change)),
})

const inBlock = (block: Block, isQuiz: boolean, change: Change): Block => ({
  ...inMedia(inPart(block, `${block.id}.`, ofBlock, change), block.id, change),
  questions: block.questions.map((question) => {
    const next = inQuestion(question, change)
    return isQuiz ? inKey(next, change) : next
  }),
})

/** Where the translations say the name of an option. */
export const labelKeyOf = (question: string, option: string) => `${question}.options.${option}.label`

function inQuestion(question: Question, change: Change): Question {
  const { id } = question
  const next = inMedia(inPart(question, `${id}.`, ofQuestion, change), id, change)
  const rows =
    question.type === 'matrix'
      ? { rows: question.rows.map((row) => inPart(row, `${id}.rows.${row.id}.`, ofRow, change)) }
      : {}
  const columns =
    question.type === 'table'
      ? { columns: question.columns.map((column) => inColumn(column, `${id}.columns.${column.id}`, change)) }
      : {}
  const daysOff =
    question.type === 'schedule' && question.daysOff
      ? {
          daysOff: question.daysOff.map((each) =>
            inPart(each, `${id}.daysOff.${each.id}.`, ofDayOff, change),
          ),
        }
      : {}
  const names = question.type === 'matrix' ? ofPlainOption : ofOption
  const options =
    'options' in question
      ? {
          options: question.options.map((option) => {
            const key = `${id}.options.${option.id}`
            const said = inPart(option, `${key}.`, names, change)
            return 'image' in said && said.image
              ? { ...said, image: inImage(said.image, `${key}.image`, 'image', change) }
              : said
          }),
        }
      : {}
  return inPart(
    inPart({ ...next, ...rows, ...columns, ...daysOff, ...options } as Question, `${id}.`, ofEnds, change),
    `${id}.`,
    ofLimits,
    change,
  )
}

const inColumn = (column: TableColumn, place: string, change: Change): TableColumn => {
  const next = inPart(column, `${place}.`, ofColumn, change)
  return 'options' in next
    ? {
        ...next,
        options: next.options.map((option) =>
          inPart(option, `${place}.options.${option.id}.`, ofPlainOption, change),
        ),
      }
    : next
}

/** What is said of the right answer. What it can be written as is not translated: there can be several in any language. */
function inKey(question: Question, change: Change): Question {
  if (!('answerKey' in question) || !question.answerKey) return question
  const place = `${question.id}.answerKey`
  const answerKey = inPart(question.answerKey, `${place}.`, ofKey, change)
  const messages =
    'messages' in answerKey &&
    answerKey.messages &&
    Object.fromEntries(
      Object.entries(answerKey.messages).map(([id, text]) => [
        id,
        (text.trim() && change({ key: `${place}.messages.${id}`, kind: 'said', text })?.text) || text,
      ]),
    )
  return { ...question, answerKey: { ...answerKey, ...(messages && { messages }) } } as Question
}

type Media = Pick<Block, 'image' | 'video' | 'documents'>
function inMedia<Each extends Media>(part: Each, id: string, change: Change): Each {
  const { image, video, documents } = part
  return {
    ...part,
    ...(image && { image: inImage(image, `${id}.image`, 'image', change) }),
    ...(video && { video: inPart(video, `${id}.video.`, ofVideo, change) }),
    ...(documents && {
      documents: documents.map((each) => inPart(each, `${id}.documents.${each.id}.`, ofDocument, change)),
    }),
  }
}

/** Of one that is only decoration nothing is said. */
const inImage = <Each extends { alt?: string; decorative?: boolean }>(
  image: Each,
  key: string,
  kind: TextKind,
  change: Change,
): Each => (image.decorative ? image : inPart(image, `${key}.`, { alt: { kind } }, change))

/** The properties of something that are texts, with the format of each one. */
function inPart<Each extends object>(part: Each, before: string, texts: Texts, change: Change): Each {
  const next = { ...part } as Record<string, unknown>
  const format: Record<string, Mark[] | undefined> = { ...(next['format'] as Record<string, Mark[]>) }
  for (const [name, { kind, format: allowed }] of Object.entries(texts)) {
    const text = next[name]
    if (typeof text !== 'string' || text.trim() === '') continue
    const says = change({ key: `${before}${name}`, kind, text, marks: format[name], format: allowed })
    if (!says) continue
    next[name] = says.text
    if (allowed && says.marks?.length) format[name] = says.marks
    else delete format[name]
  }
  if (Object.keys(format).length > 0) next['format'] = format
  else delete next['format']
  return next as Each
}

/** All the texts that a form has, in the language in which it was written. */
export function textsOf(form: Translatable): FormText[] {
  const texts: FormText[] = []
  withTexts(form, (text) => {
    texts.push(text)
    return undefined
  })
  return texts
}

/** What there is of a text in another language. */
export const translationOf = (
  { translations }: Pick<Translatable, 'translations'>,
  language: string,
  key: string,
): Translation | undefined => {
  const texts = translations?.[language]?.texts
  return texts && Object.hasOwn(texts, key) ? texts[key] : undefined
}

/** The form as it is read in one of its languages. What is not translated is as it was written. */
export function translated<Each extends Translatable>(form: Each, language: string): Each {
  const { translations, ...original } = form
  if (language === form.language || !translations) return original as Each
  const next = withTexts(original as Each, ({ key, format }) => {
    const { text, format: marks } = translationOf(form, language, key) ?? {}
    return text === undefined ? undefined : { text, marks: format === 'option' ? ofAnOption(marks) : marks }
  })
  return { ...next, language }
}

/** It is pressed to choose it, so nothing else can be pressed inside it. */
const ofAnOption = (marks: Mark[] = []): Mark[] =>
  marks.map(({ size: _size, link: _link, ownLine: _ownLine, ...mark }) => mark)

/** The same, with the languages by their code, and the texts of each one as they are in the form. */
export function translationsInOrder(form: Translatable): Translations | undefined {
  if (!form.translations) return undefined
  const keys = textsOf(form).map(({ key }) => key)
  // The ones of something that is no longer in the form go at the end.
  const placeOf = (key: string) => (keys.includes(key) ? keys.indexOf(key) : keys.length)
  const languages = Object.entries(form.translations).toSorted(([one], [other]) => (one < other ? -1 : 1))
  return Object.fromEntries(
    languages.map(([language, { texts, ...rest }]) => [
      language,
      {
        ...rest,
        texts: Object.fromEntries(
          Object.entries(texts).toSorted(
            ([one], [other]) => placeOf(one) - placeOf(other) || (one < other ? -1 : 1),
          ),
        ),
      },
    ]),
  )
}

/** The texts that are still only in the language in which the form was written. */
export const untranslatedIn = (form: Translatable, language: string): string[] =>
  language === form.language
    ? []
    : textsOf(form)
        .filter(({ key }) => !translationOf(form, language, key))
        .map(({ text }) => text)

/** The ones that who answers can choose. First, the one in which it was written. */
export function languagesOf({
  language,
  translations = {},
}: Pick<Translatable, 'language' | 'translations'>) {
  const others = Object.entries(translations).filter(([other, { offered }]) => offered && other !== language)
  const names = new Map(others.map(([other]) => [other, ownLanguageName(other)]))
  return [
    language,
    ...[...names.keys()].toSorted((one, other) => names.get(one)!.localeCompare(names.get(other)!)),
  ]
}

/** The one in which it has been answered, if it could be chosen. */
export const answeredIn = (form: Translatable, language: string | null | undefined): string | undefined => {
  const languages = languagesOf(form)
  return languages.length > 1 && language && languages.includes(language) ? language : undefined
}

/** What who answers receives, without what says which answers are right nor what the unit fills in. */
export function asOffered<Each extends Translatable>(form: Each): Each {
  const offered = withoutTeam(form)
  return inItsLanguages(offered.pages ? { ...offered, ...withoutKeys(offered as unknown as Form) } : offered)
}

/** Only the languages that are offered, and of each one only what is of its texts. */
export function inItsLanguages<Each extends Translatable>(form: Each): Each {
  const { translations, ...rest } = form
  if (!translations) return form
  const keys = new Set(textsOf(form).map(({ key }) => key))
  const [, ...others] = languagesOf(form)
  if (others.length === 0) return rest as Each
  const offered = others.map((language) => {
    const texts = Object.entries(translations[language]!.texts)
      .filter(([key]) => keys.has(key))
      .map(([key, { from: _from, ...translation }]) => [key, translation] as const)
    return [language, { offered: true, texts: Object.fromEntries(texts) }] as const
  })
  return { ...rest, translations: Object.fromEntries(offered) } as Each
}
