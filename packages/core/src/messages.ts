import type { AnswerProblem } from './answers.ts'
import { schemaVersion } from './form.ts'
import { formatDay, formatNumber } from './format.ts'
import { backdrops, covers, focuses, themes } from './look.ts'
import { type FileKind, fileKinds, kindsOf, largestFileOf, mostFilesOf } from './questions/file.ts'
import { inks } from './questions/format.ts'
import { type Question, questionTypes } from './questions/index.ts'
import type { Mistake, MistakeCode } from './questions/type.ts'

// All the text of this package that people read.

/** The address of a form whose title has no letters. */
export const unnamed = 'formulario'

const amount = (limit: Limit, one: string, several: string) =>
  `${formatNumber(limit)} ${Number(limit) === 1 ? one : several}`

type Limit = number | string
/** The ones of a limit, which is what the message of a question explains. */
const limits: Partial<Record<AnswerProblem['code'], (limit: Limit) => string>> = {
  'too-short': (limit) => `Escribe al menos ${amount(limit, 'carácter', 'caracteres')}.`,
  'too-long': (limit) => `El máximo es de ${amount(limit, 'carácter', 'caracteres')}.`,
  'too-many-decimals': (limit) =>
    Number(limit) === 0
      ? 'Escribe un número sin decimales.'
      : `Escribe como mucho ${amount(limit, 'decimal', 'decimales')}.`,
  'too-small': (limit) => `El mínimo es ${formatNumber(limit)}.`,
  'too-big': (limit) => `El máximo es ${formatNumber(limit)}.`,
  'too-early': (limit) => `La primera fecha posible es el ${formatDay(limit)}.`,
  'too-late': (limit) => `La última fecha posible es el ${formatDay(limit)}.`,
  'too-few': (limit) => `Elige al menos ${formatNumber(limit)}.`,
  'too-many': (limit) => `Elige como mucho ${formatNumber(limit)}.`,
  'too-many-files': (limit) => `Adjunta como mucho ${amount(limit, 'fichero', 'ficheros')}.`,
  'too-heavy': (limit) => `El máximo son ${formatNumber(limit)} MB.`,
}
const others: Partial<Record<AnswerProblem['code'], string>> = {
  missing: 'Falta responder esta pregunta.',
  'not-a-number': 'Escribe un número.',
  'not-a-date': 'Esa fecha no existe.',
  'not-an-email': 'Escribe un correo completo, como nombre@example.org.',
  'not-an-option': 'Elige una de las opciones.',
  'missing-text': 'Escribe cuál.',
  'not-together': 'Has marcado dos opciones que no pueden ir juntas.',
  'missing-rows': 'Falta responder alguna fila.',
  program: 'Los programas no se admiten. Si hace falta, comprímelo en un .zip.',
  'empty-file': 'Está vacío.',
}

/** What is said to the person who answers. */
export function problemText({ code, limit }: AnswerProblem, question?: Question): string {
  const limitText = limits[code]
  if (limitText && limit !== undefined) return question?.message || limitText(limit)
  // As it is, it looks as if it were already done.
  if (code === 'missing' && question?.type === 'ranking')
    return 'Ordena la lista, o di que te vale como está.'
  if (code === 'missing' && question?.type === 'file') return 'Adjunta un fichero.'
  if (code === 'other-kind-of-file' && question?.type === 'file') {
    const kinds = kindsOf(question)
    if (kinds) return `Aquí sólo valen ${list.format(kinds.map((kind) => files[kind].several))}.`
  }
  // The browser never sends the rest: it is another program.
  return others[code] ?? 'Esta respuesta no vale para esta pregunta.'
}

const list = new Intl.ListFormat('es', { type: 'conjunction' })
const alternatives = new Intl.ListFormat('es', { type: 'disjunction' })

const files: Record<FileKind, { one: string; name: string; several: string; isFeminine?: true }> = {
  pdf: { one: 'un PDF', name: 'PDF', several: 'PDF' },
  document: { one: 'un documento de texto', name: 'documento de texto', several: 'documentos de texto' },
  sheet: {
    one: 'una hoja de cálculo',
    name: 'hoja de cálculo',
    several: 'hojas de cálculo',
    isFeminine: true,
  },
  slides: { one: 'una presentación', name: 'presentación', several: 'presentaciones', isFeminine: true },
  image: { one: 'una imagen', name: 'imagen', several: 'imágenes', isFeminine: true },
  audio: { one: 'un audio', name: 'audio', several: 'audios' },
  video: { one: 'un vídeo', name: 'vídeo', several: 'vídeos' },
  archive: { one: 'un fichero comprimido', name: 'fichero comprimido', several: 'ficheros comprimidos' },
}
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** What a question of files takes, to read it before choosing them. The limit is the one of the installation. */
export function acceptedText(question: Extract<Question, { type: 'file' }>, limit?: number): string {
  const kinds = kindsOf(question)
  const most = mostFilesOf(question)
  const size = `de ${formatNumber(largestFileOf(question, limit))} MB como máximo`
  if (most === 1) {
    const what = kinds
      ? alternatives.format(kinds.map((kind) => files[kind].one))
      : 'un fichero de cualquier tipo'
    return `${capital(what)}, ${size}.`
  }
  if (!kinds) return `Hasta ${most} ficheros de cualquier tipo, ${size} cada uno.`
  const [first] = kinds
  if (kinds.length === 1) {
    const { several, isFeminine } = files[first!]
    return `Hasta ${most} ${several}, ${size} cada ${isFeminine ? 'una' : 'uno'}.`
  }
  const names = alternatives.format(kinds.map((kind) => files[kind].name))
  return `Hasta ${most} ficheros. ${capital(names)}, ${size} cada uno.`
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
  goTo: 'el identificador de una página, o «#end»',
  kinds: `uno de estos: ${fileKinds.join(', ')}`,
  ink: `uno de estos: ${inks.join(', ')}`,
  size: 'small o large',
  theme: `uno de estos: ${themes.join(', ')}, own`,
  color: 'un color, como #2b50ec, en minúsculas',
  backdrop: `uno de estos: ${backdrops.join(', ')}`,
  cover: `uno de estos: ${covers.join(', ')}`,
  focus: `uno de estos: ${focuses.join(', ')}`,
  link: 'una dirección completa, que empieza por https://, http:// o mailto:',
  sha256: 'la huella SHA-256 de una imagen: 64 cifras y letras de la «a» a la «f»',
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
  'repeated-id': (detail, other) => `«${detail}» ya está en ${other}.`,
  'no-pages': () => 'hace falta al menos una página.',
  'no-text': () => 'falta el texto.',
  'no-questions': () => 'hace falta al menos una pregunta.',
  'empty-page': () => 'la página está vacía.',
  'no-options': () => 'hace falta al menos una.',
  'repeated-label': () => 'dice lo mismo que otra.',
  'greater-than': (detail) => `es mayor que ${detail}.`,
  'more-than-options': () => 'es mayor que el número de opciones.',
  'too-many-options': (detail) => `el máximo es de ${detail}.`,
  'no-source': (detail) => `«${detail}» no es una pregunta con respuestas para elegir.`,
  'source-not-before': (detail) => `«${detail}» no va antes.`,
  'source-moves': (detail) => `«${detail}» puede salir después, porque su bloque cambia de orden.`,
  'no-answers': () => 'falta decir con qué respuestas.',
  'unknown-answer': (detail) => `«${detail}» no es una respuesta de esa pregunta.`,
  'no-target': (detail) => `no hay ninguna página «${detail}».`,
  'target-not-after': (detail) => `la página «${detail}» no va después.`,
  'two-deciders': (detail) => `en su página ya decide «${detail}» a dónde se va.`,
  unreachable: () => 'nadie puede llegar a esta página.',
  'no-image-text': () => 'falta decir qué se ve, o que es sólo un adorno.',
  'no-video': () => 'falta la dirección, o no empieza por «https://».',
  'no-video-title': () => 'falta decir de qué trata.',
  'no-image-file': () => 'el fichero no trae esa imagen, o no es un JPG, un PNG o un WebP.',
}

/** What is said to the person who writes the form. */
export function mistakeText({ path, code, detail = '', other }: Mistake): string {
  const text = mistakes[code](detail, other)
  return code === 'newer-version' || path === '' ? text : `${path}: ${text}`
}
