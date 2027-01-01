import {
  type Datum,
  everyPage,
  type Form,
  onlyInRequests,
  type Question,
  questionsOf,
  type SubmissionDatum,
  submissionData,
} from '@kaduforms/core'
import { room } from './line.ts'
import { bare, email, ofSomebody, passport } from './words.ts'

// In a document that somebody has: where something had to be written by hand, and what of the form would be written there.

/** Something to fill in, in a line. */
export interface Gap {
  from: number
  to: number
  /** What was written in it, such as `[Name of the centre]`. */
  name?: string
  /** It is a whole day, such as `__ de ________ de 20__`. */
  isDay?: boolean
}

const blank = String.raw`(?:_{2,}|[xX]{2,})`
const day = new RegExp(
  String.raw`(?:${blank}|\bdd|\d{1,2})\s?(?:d[e']\s?|/|-)\s?(?:${blank}|\bmm\b|\bmes\b)\s?(?:del?\s|/|-)\s?(?:(?:20|2\.0)?${blank}|\baaaa\b|(?:20)?\d{2}\b)`,
  'i',
)
/** «siglo XX» is not one. */
const crosses = /(?<![\p{L}\d])[xX]{3,}(?:[.,/-][xX]{2,})*(?:-[xX])?(?![\p{L}\d])/u
const longestName = 60
const named = [/\[([^[\]\n]+)\]/, /\{\{?([^{}\n]+)\}\}?/, /<<([^<>\n]+)>>/, /<([^<>\n@/]+)>/].map(
  (pattern) => new RegExp(pattern, 'u'),
)
const any = new RegExp(
  [day, new RegExp(`${room}+`), crosses, ...named].map(({ source }) => `(?:${source})`).join('|'),
  'giu',
)

/** All the ones of a line, in order. */
export const gapsIn = (line: string): Gap[] =>
  [...line.matchAll(any)].flatMap((match): Gap[] => {
    const { 0: found, index } = match
    const name = match.slice(1).find((group) => group !== undefined)
    if (name !== undefined && (!/\p{L}{2}/u.test(name) || name.length > longestName)) return []
    return [
      {
        from: index,
        to: index + found.length,
        ...(name !== undefined && { name: name.trim() }),
        ...(new RegExp(`^(?:${day.source})$`, 'i').test(found) && { isDay: true }),
      },
    ]
  })

/** What is said in many questions, and does not say of what each one is. */
const usual =
  /^(?:del?|la|el|los|las|lo|y|o|a|en|con|un|una|unos|unas|su|sus|tu|tus|que|por|para|al|se|es|si|cual|cuales|d|na|no|do|da|i|el|els|les|amb|per|of|the|and|in|to|for|your|with|completo)$/
/** Each word without what says that there are several. */
const wordsIn = (text: string): string[] =>
  bare(text)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !usual.test(word))
    .map((word) => (word.length > 3 ? word.replace(/e?s$/, '') : word))

/** Who it is about, without saying that it is a name. */
const somebody =
  /(?:(?:^|[^a-z])(?:don|dona|dna|d|sr|sra|senor|senora)(?:[\s./ª]*(?:dona|dna|na|d|a|sra))?[\s./ª]*|\b(?:alumn[oae]|estudiante?|estudiant|solicitante?|sol.licitant|interesad[oa]|persona)(?:[/(](?:a|o|es?)\)?)?)\s*[:,]?\s*$/
/** Who signs it, and not who has asked for it. */
const ofOffice =
  /^,?\s*(?:(?:como|en calidad de|en su calidad de|com a)\s+)?(?:la |el )?(?:director|jef[ea]|cap\b|decan|dega|vice|rector|secretari|responsable|coordinador|tutor|gerent|profesor|professor)/
/** «D.N.I.» is «DNI». */
const withoutDots = (text: string) =>
  text.replaceAll(/\b(?:[a-z]\.){2,}/gi, (found) => found.replaceAll('.', ''))
/** «Madrid, __ de ______ de 20__»: the day in which it is signed, in a line of its own. */
const isOnlyPlace = (before: string, after: string) =>
  /^(?:en )?[\p{L} ]{2,30}(?:,| a|, a)\s*$/iu.test(before) && /^\s*\.?$/.test(after)
const begins = /\b(?:primer|inicio|inici|comienzo|empiez|desde|salida|llegada|entrada|from|start|first)/
const ends = /\b(?:ultim|fin|final|acab|termin|hasta|vuelta|regreso|salida|until|end|last)/

interface Candidate {
  datum: Datum
  /** What it is called, and the other ways in which it can be asked for. */
  names: string[]
  question?: Question
}

/** «Name and surname» is also what is asked for with only «Name». */
const andSurname = /\s+(?:y|i|e|and)\s+(?:apellidos?|cognoms?|apelidos?|surname)/i

const ofSubmission: Record<SubmissionDatum, string[]> = {
  number: ['número de solicitud', 'número de registro', 'número de la solicitud', 'referencia'],
  sent: ['fecha de solicitud', 'fecha de la solicitud', 'fecha de envío', 'fecha de presentación'],
  person: ['nombre'],
  email: ['correo', 'correo electrónico', 'email'],
  state: ['estado de la solicitud', 'resolución'],
  since: ['fecha de resolución', 'fecha de la resolución', 'fecha de concesión', 'fecha de autorización'],
  answers: [],
}

const candidatesOf = (form: Form): Candidate[] => [
  ...questionsOf(everyPage(form)).map((question) => ({
    datum: { question: question.id },
    names: [question.label, ...question.label.split(andSurname).slice(0, 1)],
    question,
  })),
  ...submissionData
    .filter((each) => form.request || !onlyInRequests.includes(each))
    .map((each) => ({ datum: { submission: each }, names: ofSubmission[each] })),
]

/** What goes just before and just after a gap, in its line. */
export interface Around {
  before: string
  after: string
}

const only = (found: Candidate[]) => (found.length === 1 ? found[0]!.datum : undefined)

/** How alike they are, from 0 to 1. The last word before a gap says more than the others. */
const alike = (said: string[], name: string): number => {
  const words = wordsIn(name)
  if (words.length === 0 || said.length === 0) return 0
  const near = said.slice(-words.length - 2)
  const common = words.filter((word) => near.includes(word)).length
  return common === 0 ? 0 : (common / words.length + (words.includes(said.at(-1)!) ? 1 : 0)) / 2
}

const best = (said: string[], among: Candidate[]): Datum | undefined => {
  const scored = among
    .map(({ datum, names }) => ({ datum, score: Math.max(0, ...names.map((name) => alike(said, name))) }))
    .toSorted((one, other) => other.score - one.score)
  const [first, second] = scored
  return first && first.score >= enough && first.score > (second?.score ?? 0) ? first.datum : undefined
}

const hasAll = (said: string[], words: string[]) =>
  words.length > 0 && words.every((word) => said.includes(word))

/**
 * What would be written in a gap, by what it is called or by what goes before it. A wrong datum in a certificate is worse than a gap:
 * if it is not clear, or there are two that are as good as each other, nothing.
 */
export function datumsFor(form: Form): (gap: Gap, around: Around) => Datum | undefined {
  const all = candidatesOf(form)
  const questions = all.filter(({ question }) => question)
  const ofType = (type: string) => questions.filter(({ question }) => question!.type === type)

  const ofKind = (said: string): Datum | undefined => {
    const [kind] = ofSomebody.find(([, pattern]) => pattern.test(said)) ?? []
    if (kind) return only(ofType(kind))
    if (passport.test(said)) return only(ofType('identity'))
    if (email.test(said)) return only(ofType('email')) ?? { submission: 'email' }
    return undefined
  }

  const ofDay = (before: string, after: string): Datum | undefined => {
    const days = ofType('date')
    const own = /\b(?:del?|desde(?: el)?|from)\s*$/.test(before) && /^\s*(?:al?|hasta|to|until)\b/.test(after)
    const pattern = own ? begins : /\b(?:al|hasta(?: el)?|until)\s*$/.test(before) ? ends : undefined
    return pattern && only(days.filter(({ names }) => names.some((name) => pattern.test(bare(name)))))
  }

  /** «____ euros», «____ semanas». */
  const ofUnit = (after: string): Candidate[] => {
    const isMoney = /^\s*(?:€|euros?\b|eur\b)/i.test(after)
    const [unit] = wordsIn(after.slice(0, 20))
    return ofType('number').filter(({ question, names }) => {
      const { unit: its } = question as { unit?: string }
      if (isMoney) return its === '€'
      return unit !== undefined && (its ? [its] : names).some((each) => wordsIn(each).includes(unit))
    })
  }

  return ({ name, isDay }, { before, after }) => {
    /** Since the last sign that divides a sentence: what goes before it is about another thing. */
    const near =
      name ??
      withoutDots(before)
        .split(/[.;,()]\s|\t/)
        .findLast((part) => part.trim() !== '') ??
      ''
    const said = bare(near)
    const words = wordsIn(near)
    const found = ofKind(said) ?? ofDay(said, bare(after))
    if (found) return found
    const amounts = ofUnit(after)
    // «Ayuda» can be any of several amounts: then it has to have the whole name of one of them.
    if (amounts.length > 1)
      return only(amounts.filter(({ names }) => names.some((each) => hasAll(words, wordsIn(each)))))
    if (amounts.length > 0) return only(amounts)
    if (isDay && (/(?:^|\ben [a-z ]+ )a$/.test(said) || isOnlyPlace(before, after)))
      return { submission: form.request ? 'since' : 'sent' }
    const among = isDay
      ? all.filter(({ question, datum }) =>
          question
            ? question.type === 'date'
            : 'submission' in datum && ['sent', 'since'].includes(datum.submission),
        )
      : all
    const own =
      best(
        words,
        questions.filter((each) => among.includes(each)),
      ) ?? best(words, among)
    if (own) return own
    if (!name && somebody.test(said) && !ofOffice.test(bare(after)))
      return best(['nombre'], questions) ?? best(['nom'], questions) ?? { submission: 'person' }
    return undefined
  }
}
/** Its last word and no other one of several, or half of all of them. */
const enough = 0.6
