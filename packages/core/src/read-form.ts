import type { TSchema } from 'typebox'
import { Value } from 'typebox/value'
import { type DocumentContents, documentsOf, isDocumentData } from './documents.ts'
import { everyPage, type Form, Outline, schemaVersion } from './form.ts'
import { type ImageContents, imagesOf, isImageData } from './images.ts'
import { conditionNames, type ConditionName, schemaOfCheck, schemaOfCondition } from './questions/branches.ts'
import { questionTypes } from './questions/index.ts'
import { limitsFrom, schemaOfLimit, withLimits } from './questions/limits.ts'
import { columnSchemas, columnTypeNames, isColumnType } from './questions/table.ts'
import type { Mistake } from './questions/type.ts'
import { usualStates } from './request.ts'

/** Turn into a form what comes from a file, or say everything that is wrong. A draft that is half done is a form. */
export function readForm(value: unknown): { form: Form } | { mistakes: Mistake[] } {
  const { schemaVersion: version } = Object(value) as { schemaVersion?: unknown }
  if (typeof version === 'number' && version > schemaVersion)
    return { mistakes: [{ path: 'schemaVersion', code: 'newer-version', detail: `${version}` }] }

  const mistakes = [
    ...mistakesIn(Outline, value, ''),
    ...mistakesInQuestions(value),
    ...mistakesInConditions(value),
  ]
  if (mistakes.length === 0) mistakes.push(...repeatedIds(value as Form))
  return mistakes.length > 0 ? { mistakes } : { form: value as Form }
}

/** A form with what it needs that is not in its definition. */
export interface WholeForm {
  form: Form
  images: ImageContents
  documents: DocumentContents
}

/** The same with a file, that also has the content of the images and of the documents. The ones that nobody uses are not read. */
export function readFormFile(value: unknown): WholeForm | { mistakes: Mistake[] } {
  const isObject = typeof value === 'object' && value !== null && !Array.isArray(value)
  const {
    images: written,
    documents: attached,
    ...definition
  } = (isObject ? value : {}) as {
    images?: unknown
    documents?: unknown
  }
  const read = readForm(isObject ? definition : value)
  if ('mistakes' in read) return read
  const [ofImages, ofDocuments] = [written, attached].map(
    (contents) => new Map(Object.entries(Object(contents) as Record<string, unknown>)),
  ) as [Map<string, unknown>, Map<string, unknown>]
  const images: ImageContents = {}
  const mistakes = imagesOf(read.form).flatMap(({ path, image: { sha256 } }): Mistake[] => {
    const content = ofImages.get(sha256)
    if (!isImageData(content)) return [{ path, code: 'no-image-file' }]
    images[sha256] = content
    return []
  })
  const documents: DocumentContents = {}
  for (const { path, document } of documentsOf(read.form)) {
    const content = ofDocuments.get(document.sha256)
    if (isDocumentData(content)) documents[document.sha256] = content
    else mistakes.push({ path, code: 'no-document-file' })
  }
  return mistakes.length > 0 ? { mistakes } : { form: read.form, images, documents }
}

const list = (owner: unknown, name: string): unknown[] => {
  const items = Object(owner)[name] as unknown
  return Array.isArray(items) ? items : []
}

/** The pages, and what the unit fills in, with where each one is. */
const pagesIn = (value: unknown): { page: unknown; inPage: string }[] => [
  ...list(value, 'pages').map((page, p) => ({ page, inPage: `pages[${p}]` })),
  { page: Object(value).team as unknown, inPage: 'team' },
]

/** Each one is checked with its type. A part that is not even a list has already been said. */
function mistakesInQuestions(value: unknown): Mistake[] {
  return pagesIn(value).flatMap(({ page, inPage }) =>
    list(page, 'blocks').flatMap((block, b) =>
      list(block, 'questions').flatMap((question, q) => {
        const path = `${inPage}.blocks[${b}].questions[${q}]`
        const { type } = Object(question) as { type?: unknown }
        if (type === undefined) return [{ path: `${path}.type`, code: 'missing-property' } as const]
        if (typeof type !== 'string' || !Object.hasOwn(questionTypes, type))
          return [{ path: `${path}.type`, code: 'unknown-type' } as const]
        const { schema } = questionTypes[type as keyof typeof questionTypes]
        if (type === 'table') {
          const columns = list(question, 'columns')
          return [
            ...mistakesIn(
              schema,
              columns.length > 0 ? { ...(question as object), columns: [] } : question,
              path,
            ),
            ...columns.flatMap((column, c) => mistakesInColumn(column, `${path}.columns[${c}]`)),
          ]
        }
        const fixed = 'min' in schema.properties ? withLimits(question as object, () => undefined) : question
        const found = [
          ...mistakesIn(schema, fixed, path),
          ...(fixed === question ? [] : limitsFrom(question as object)).flatMap(({ name, from }) =>
            mistakesIn(schemaOfLimit(type, from), from, `${path}.${name}`),
          ),
        ]
        return type === 'time' ? found.map(inHours) : found
      }),
    ),
  )
}

/** The limits of a date have the same names. */
const inHours = (mistake: Mistake): Mistake =>
  ['min', 'max'].includes(mistake.detail ?? '') ? { ...mistake, detail: 'time' } : mistake

function mistakesInColumn(column: unknown, path: string): Mistake[] {
  const { type } = Object(column) as { type?: unknown }
  if (type === undefined) return [{ path: `${path}.type`, code: 'missing-property' }]
  if (!isColumnType(type))
    return [{ path: `${path}.type`, code: 'unknown-column', detail: columnTypeNames.join(', ') }]
  const found = mistakesIn(columnSchemas[type], column, path)
  return type === 'time' ? found.map(inHours) : found
}

/** A condition, and each one of its checks, with what it seems to be. */
function mistakesInCondition(part: unknown, path: string, property: ConditionName = 'showIf'): Mistake[] {
  const condition = (Object(part) as Partial<Record<ConditionName, unknown>>)[property]
  // If it is not even an object, it has already been said.
  if (typeof condition !== 'object' || condition === null || Array.isArray(condition)) return []
  const name = ['all', 'any'].find((each) => each in condition)
  return [
    ...mistakesIn(schemaOfCondition(condition), condition, `${path}.${property}`),
    ...(name ? list(condition, name) : []).flatMap((check, index) =>
      typeof check === 'object' && check !== null
        ? mistakesIn(schemaOfCheck(check), check, `${path}.${property}.${name}[${index}]`)
        : [],
    ),
  ]
}

const mistakesInConditions = (value: unknown): Mistake[] => [
  ...pagesIn(value).flatMap(({ page, inPage }) => [
    ...mistakesInCondition(page, inPage),
    ...list(page, 'blocks').flatMap((block, b) => [
      ...mistakesInCondition(block, `${inPage}.blocks[${b}]`),
      ...list(block, 'questions').flatMap((question, q) =>
        conditionNames.flatMap((name) =>
          mistakesInCondition(question, `${inPage}.blocks[${b}].questions[${q}]`, name),
        ),
      ),
    ]),
  ]),
  ...list(value, 'letters').flatMap((letter, l) =>
    list(letter, 'passages').flatMap((passage, p) =>
      mistakesInCondition(passage, `letters[${l}].passages[${p}]`),
    ),
  ),
]

/** The errors of the library, with our codes: people read them in their language, and with the place. */
function mistakesIn(schema: TSchema, value: unknown, start: string): Mistake[] {
  return Value.Errors(schema, value).flatMap((error): Mistake[] => {
    const path = joinPath(start, error.instancePath)
    const inside = (name: string) => (path === '' ? name : `${path}.${name}`)
    switch (error.keyword) {
      case 'required':
        return error.params.requiredProperties.map((name) => ({
          path: inside(name),
          code: 'missing-property',
        }))
      case 'additionalProperties':
        return error.params.additionalProperties.map((name) => ({
          path: inside(name),
          code: 'unknown-property',
        }))
      // The same as the previous one, said again by the property.
      case 'boolean':
        return []
      case 'minimum':
        return [{ path, code: 'below-minimum', detail: `${error.params.limit}` }]
      case 'maximum':
        return [{ path, code: 'above-maximum', detail: `${error.params.limit}` }]
      case 'maxLength':
        return [{ path, code: 'longer-than', detail: `${error.params.limit}` }]
      // The pages are the only list that cannot be empty, not even in a draft.
      case 'minItems':
        return [{ path, code: 'no-pages' }]
      case 'type':
        return [{ path, code: 'wrong-value', detail: `${error.params.type}` }]
      default:
        return [
          {
            path,
            code: 'wrong-value',
            detail:
              path
                .split('.')
                .at(-1)
                ?.replace(/\[\d+\]$/, '') ?? '',
          },
        ]
    }
  })
}

/** `/pages/0/title` is `pages[0].title`, which is how the code writes it. */
const joinPath = (start: string, pointer: string) =>
  `${start}${pointer.replace(/\/(\d+)(?=\/|$)/g, '[$1]').replaceAll('/', '.')}`.replace(/^\./, '')

function repeatedIds(form: Form): Mistake[] {
  const { pages, requestStates = [], letters = [] } = form
  const mistakes: Mistake[] = []
  const look = (id: string, path: string, places: Map<string, string>) => {
    const other = places.get(id)
    if (other === undefined) places.set(id, path)
    else mistakes.push({ path: `${path}.id`, code: 'repeated-id', detail: id, other })
  }
  const states = new Map<string, string>()
  for (const [s, { id, kind }] of requestStates.entries()) {
    const path = `requestStates[${s}]`
    // With the name of a usual one, it is that one with another name.
    if (id !== kind && usualStates.some((usual) => usual === id))
      mistakes.push({ path: `${path}.id`, code: 'usual-state', detail: id })
    else look(id, path, states)
  }
  const ofLetters = new Map<string, string>()
  for (const [l, { id, passages = [] }] of letters.entries()) {
    look(id, `letters[${l}]`, ofLetters)
    const inLetter = new Map<string, string>()
    for (const [p, passage] of passages.entries()) look(passage.id, `letters[${l}].passages[${p}]`, inLetter)
  }
  const places = new Map<string, string>()
  for (const [p, page] of everyPage(form).entries()) {
    const inPage = p < pages.length ? `pages[${p}]` : 'team'
    look(page.id, inPage, places)
    for (const [b, block] of page.blocks.entries()) {
      look(block.id, `${inPage}.blocks[${b}]`, places)
      const inBlock = new Map<string, string>()
      for (const [d, { id }] of (block.documents ?? []).entries())
        look(id, `${inPage}.blocks[${b}].documents[${d}]`, inBlock)
      for (const [q, question] of block.questions.entries()) {
        const path = `${inPage}.blocks[${b}].questions[${q}]`
        look(question.id, path, places)
        const lists = {
          options: 'options' in question ? question.options : [],
          rows: 'rows' in question ? question.rows : [],
          columns: question.type === 'table' ? question.columns : [],
          daysOff: question.type === 'schedule' ? (question.daysOff ?? []) : [],
          documents: question.documents ?? [],
          ...(question.type === 'table' &&
            Object.fromEntries(
              question.columns.map((column, c) => [
                `columns[${c}].options`,
                'options' in column ? column.options : [],
              ]),
            )),
        }
        for (const [name, items] of Object.entries(lists)) {
          const ids = new Map<string, string>()
          for (const [i, { id }] of items.entries()) look(id, `${path}.${name}[${i}]`, ids)
        }
      }
    }
  }
  return mistakes
}
