import type { AnswerProblem } from './answers.ts'
import { functionNames } from './calculation/functions.ts'
import type { FaultCode } from './calculation/parse.ts'
import { schemaVersion } from './form.ts'
import { formatAmount, formatDay, formatNumber } from './format.ts'
import { backdrops, covers, focuses, themes } from './look.ts'
import { fileKinds, kindsOf, largestFileOf, mostFilesOf } from './questions/file.ts'
import { inks } from './questions/format.ts'
import { type Question, questionTypes } from './questions/index.ts'
import { type Pattern, patternTexts, ruleOf } from './questions/pattern.ts'
import { mostDaysOff } from './questions/schedule.ts'
import type { CellProblem, TableColumn } from './questions/table.ts'
import type { Mistake, MistakeCode } from './questions/type.ts'
import { mostLetters } from './letter.ts'
import { mostOwnStates, ownKinds } from './request.ts'
import { wordsOf } from './words/index.ts'

// What people read of this package. For who answers, each language has its own file in `words`. The rest is only for who makes
// the forms, in Spanish.

/** The address of a form whose title has no letters. */
export const unnamed = 'formulario'

/** What is said to the person who answers, in its language. */
export function problemText(
  { code, limit, cells = [] }: AnswerProblem,
  question?: Question,
  language?: string,
): string {
  const words = wordsOf(language)
  const { limits, noDecimals, problems, problem, unsorted, noFile, onlyKinds, files, and } = words
  const limitText = code in limits ? limits[code as keyof typeof limits] : undefined
  if (limitText && limit !== undefined) {
    if (question?.message) return question.message
    if (code === 'too-many-decimals' && Number(limit) === 0) return noDecimals
    return limitText(limitOf(code, limit, question, language), Number(limit) === 1)
  }
  if (question && 'pattern' in question && question.pattern?.rule === ruleOf(code))
    return question.message || patternText(question.pattern, language)
  // As it is, it looks as if it were already done.
  if (code === 'missing' && question?.type === 'ranking') return unsorted
  if (code === 'missing' && question?.type === 'file') return noFile
  if (code === 'missing' && question?.type === 'consent') return words.notAccepted
  if (code === 'wrong-rows') return words.wrongCells(cells.length)
  if (code === 'other-kind-of-file' && question?.type === 'file') {
    const kinds = kindsOf(question)?.map((kind) => files[kind].several)
    if (kinds) return onlyKinds(and(kinds))
  }
  return (code !== 'unknown-question' && code !== 'stopped' && problems[code]) || problem
}

/** What is wrong in one of the fields of a table. In a schedule they are like columns. */
export const cellProblemText = (
  { code, limit }: CellProblem,
  column: TableColumn,
  language?: string,
): string =>
  code === 'missing'
    ? wordsOf(language).blankCell
    : // Its type is enough to know what the limit is of.
      problemText({ code, ...(limit !== undefined && { limit }) }, column as Question, language)

/** What a text has to be like, to say it before or after writing it. */
export function patternText(pattern: Pattern, language?: string): string {
  const { patterns, quoted, or } = wordsOf(language)
  return patterns[pattern.rule](or(patternTexts(pattern).map(quoted)))
}

function limitOf(
  code: AnswerProblem['code'],
  limit: number | string,
  question: Question | undefined,
  language: string | undefined,
): string {
  if (code === 'too-early' || code === 'too-late') return formatDay(limit, language)
  if (code === 'before-time' || code === 'after-time') return `${limit}`
  const isAmount = question?.type === 'number' && (code === 'too-small' || code === 'too-big')
  return formatAmount(limit, isAmount ? question.unit : undefined, language)
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** What a question of files takes, to read it before choosing them. The limit is the one of the installation. */
export function acceptedText(
  question: Extract<Question, { type: 'file' }>,
  limit?: number,
  language?: string,
): string {
  const { files, anyFile, accepted, or: either } = wordsOf(language)
  const kinds = kindsOf(question)?.map((kind) => files[kind])
  const most = mostFilesOf(question)
  const size = formatNumber(largestFileOf(question, limit), language)
  const or = (names: string[]) => capital(either(names))
  if (most === 1) return accepted.one(kinds ? or(kinds.map(({ one }) => one)) : capital(anyFile), size)
  if (!kinds) return accepted.any(most, size)
  if (kinds.length === 1) return accepted.ofOneKind(most, kinds[0]!, size)
  return accepted.ofSeveral(most, or(kinds.map(({ name }) => name)), size)
}

const values: Record<string, string> = {
  string: 'un texto',
  boolean: 'true o false',
  integer: 'un número entero',
  number: 'un número',
  array: 'una lista',
  object: 'un objeto',
  id: 'minúsculas, números y guiones, como «pick-up-day»',
  language: 'un código de idioma, como es o es-MX',
  schemaVersion: `${schemaVersion}`,
  min: 'una fecha, como 2027-03-15',
  max: 'una fecha, como 2027-03-15',
  time: 'una hora, como 09:30',
  earliest: 'una hora, como 09:30',
  latest: 'una hora, como 09:30',
  days: 'una lista con los días de la semana, del 1, que es el lunes, al 7',
  daysOff: `una lista de ${mostDaysOff} como mucho`,
  goTo: 'el identificador de una página, o «#end»',
  kinds: `uno de estos: ${fileKinds.join(', ')}`,
  kind: `uno de estos: ${ownKinds.join(', ')}`,
  requestStates: `una lista de ${mostOwnStates} como mucho`,
  letters: `una lista de ${mostLetters} como mucho`,
  ink: `uno de estos: ${inks.join(', ')}`,
  size: 'small o large',
  theme: `uno de estos: ${themes.join(', ')}, own`,
  color: 'un color, como #2b50ec, en minúsculas',
  backdrop: `uno de estos: ${backdrops.join(', ')}`,
  cover: `uno de estos: ${covers.join(', ')}`,
  focus: `uno de estos: ${focuses.join(', ')}`,
  link: 'una dirección completa, que empieza por https://, http:// o mailto:',
  name: 'el nombre de un fichero, con 150 caracteres como máximo',
  sha256: 'la huella SHA-256 de su contenido: 64 cifras y letras de la «a» a la «f»',
}

/** Why it cannot be calculated. */
const faults: Record<FaultCode, (text: string) => string> = {
  empty: () => 'falta la fórmula.',
  unfinished: () => 'la fórmula está sin terminar.',
  unexpected: (text) => `no se entiende desde «${text}».`,
  'too-deep': () => 'hay demasiados paréntesis, unos dentro de otros.',
  'unknown-function': (text) =>
    `no hay ninguna función «${text}». Las que hay son: ${functionNames.join(', ')}.`,
  'unknown-name': (text) => `no hay ninguna pregunta «${text}».`,
  'wrong-count': (text) => `a «${text}» le falta algo, o le sobra.`,
  'wrong-kind': (text) => `«${text}» no se puede hacer con eso.`,
  'not-usable': (text) => `la respuesta a «${text}» no se puede usar para calcular.`,
  'unknown-option': (text) => `«${text}» no tiene esa opción, o esa columna.`,
  'other-result': () => 'el resultado no es del tipo de la pregunta.',
}

const mistakes: Record<MistakeCode, (detail: string, other?: string) => string> = {
  'newer-version': (detail) =>
    `Está escrito con la versión ${detail} del formato, y esta instalación llega hasta la ${schemaVersion}. Hace falta una versión más nueva de Kadu Forms.`,
  'missing-property': () => 'falta.',
  'unknown-property': () => 'esa propiedad no existe.',
  'wrong-value': (detail) => `tiene que ser ${values[detail] ?? 'otra cosa'}.`,
  'below-minimum': (detail) => `el mínimo es ${detail}.`,
  'above-maximum': (detail) => `el máximo es ${detail}.`,
  'longer-than': (detail) => `el máximo es de ${detail} caracteres.`,
  'unknown-type': () =>
    `ese tipo de pregunta no existe. Los que hay son: ${Object.keys(questionTypes).join(', ')}.`,
  'unknown-column': (detail) => `una columna no puede ser de ese tipo. Los que hay son: ${detail}.`,
  'usual-state': (detail) => `«${detail}» es uno de los estados que hay siempre, y no es de ese tipo.`,
  'repeated-id': (detail, other) => `«${detail}» ya está en ${other}.`,
  'no-pages': () => 'hace falta al menos una página.',
  'no-text': () => 'falta el texto.',
  'no-questions': () => 'hace falta al menos una pregunta.',
  'empty-page': () => 'la página está vacía.',
  'empty-team': () => 'lo que rellena la unidad no tiene ninguna pregunta.',
  'not-for-team': () => 'la unidad no puede rellenar una pregunta de este tipo.',
  'no-state': (detail) => `«${detail}» no es ninguno de los estados en los que se puede poner.`,
  'empty-letter': () => 'el documento no dice nada.',
  'unknown-datum': (detail) => `«${detail}» no es ninguna pregunta, ni nada que se sepa del envío.`,
  'no-passage': (detail) => `no dice con qué condición sale el fragmento «${detail}».`,
  'other-passages': (detail) =>
    `en el idioma «${detail}» no tiene los mismos fragmentos con condición que en el original.`,
  'no-options': () => 'hace falta al menos una.',
  'repeated-label': () => 'dice lo mismo que otra.',
  'greater-than': (detail) => `es mayor que ${detail}.`,
  'more-than-options': () => 'es mayor que el número de opciones.',
  'too-many-options': (detail) => `el máximo es de ${detail}.`,
  'no-day': () => 'falta la fecha.',
  'no-columns': () => 'hace falta al menos una.',
  'only-calculated': () => 'hace falta al menos una que se rellene: todas se calculan.',
  'too-many-columns': (detail) => `el máximo es de ${detail}.`,
  'no-source': (detail) => `no hay ninguna pregunta «${detail}».`,
  'source-not-before': (detail) => `«${detail}» no va antes.`,
  'source-moves': (detail) => `«${detail}» puede salir después, porque su bloque cambia de orden.`,
  'source-of-other-type': (detail) => `«${detail}» no es del mismo tipo.`,
  'no-answers': () => 'falta decir con qué respuestas.',
  'never-true': () => 'no se puede cumplir nunca: el mínimo es mayor que el máximo.',
  'unknown-answer': (detail) => `«${detail}» no es una respuesta de esa pregunta.`,
  'no-target': (detail) => `no hay ninguna página «${detail}».`,
  'target-not-after': (detail) => `la página «${detail}» no va después.`,
  'two-deciders': (detail) => `en su página ya decide «${detail}» a dónde se va.`,
  unreachable: () => 'nadie puede llegar a esta página.',
  'never-offered': () => 'esa opción no se puede elegir con ninguna respuesta.',
  'no-formula': () => 'falta la fórmula.',
  'wrong-formula': (detail, other = '') => faults[detail as FaultCode](other),
  'stops-everybody': () => 'no deja enviar el formulario a nadie: falta con qué respuestas aparece.',
  'no-image-text': () => 'falta decir qué se ve, o que es sólo un adorno.',
  'no-video': () => 'falta la dirección, o no empieza por «https://».',
  'no-video-title': () => 'falta decir de qué trata.',
  'no-document-title': () => 'falta decir qué documento es.',
  'too-many-documents': (detail) => `el máximo es de ${detail}.`,
  'no-points': () => 'es un cuestionario, y ninguna pregunta tiene puntos.',
  'quiz-and-request': () => 'no puede ser a la vez un cuestionario y una solicitud.',
  'right-not-possible': () => 'nadie puede responder eso, por los límites de la pregunta.',
  'no-image-file': () => 'el fichero no trae esa imagen, o no es un JPG, un PNG o un WebP.',
  'no-document-file': () => 'el fichero no trae ese documento.',
}

/** What is said to the person who writes the form. */
export function mistakeText({ path, code, detail = '', other }: Mistake): string {
  const text = mistakes[code](detail, other)
  return code === 'newer-version' || path === '' ? text : `${path}: ${text}`
}
