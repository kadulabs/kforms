import {
  acceptedText,
  type Answer,
  answerLines,
  type Block,
  calculationOf,
  type FormDocument,
  type Image,
  isCalculated,
  type Option,
  type Question,
  scaleOf,
  type Video,
  withoutDashes,
} from '@kaduforms/core'
import { useSyncExternalStore } from 'react'
import { altOf } from '../fill/alt.ts'
import { endsText } from '../fill/ends.ts'
import { fewOptions, isClosed, isSearched } from '../fill/width.ts'
import type { Words } from '../words/words.ts'

// To hear what a page says, with the voices of the device.

/** What is said without stopping. */
export interface Piece {
  block: string
  /** The one that it is about, if it is of one. */
  question?: string
  text: string
}

/**
 * A block of a form, from the beginning to the end. Before the first one, what is above it in the page. Without words, only what
 * the form says: the voice of a language does not know how to say the ones of another. What is closed is only said if somebody
 * has opened it.
 */
export const spoken = (
  whole: Block,
  words: Words | undefined,
  before: (string | undefined)[] = [],
  isOpen: (part: string) => boolean = () => false,
): Piece[] =>
  [
    { block: whole.id, text: sentences(...before) },
    { block: whole.id, text: spokenBlock(whole, words, isOpen(whole.id)) },
    ...whole.questions.map((question) => ({
      block: whole.id,
      question: question.id,
      text: spokenQuestion(question, words, isOpen(question.id)),
    })),
  ].filter((piece) => piece.text !== '')

/** What it says before its questions. */
export const spokenBlock = (
  { notice, title, description, moreHelp, image, video, documents }: Block,
  words: Words | undefined,
  isOpen = false,
): string =>
  sentences(
    notice && words?.fill.notices[notice],
    title,
    withoutLines(description),
    isOpen ? withoutLines(moreHelp) : undefined,
    spokenImage(image, words),
    spokenVideo(video, words),
    ...spokenDocuments(documents, words),
  )

function spokenQuestion(question: Question, words: Words | undefined, isOpen: boolean): string {
  const text = words?.reading.spoken
  // Nobody would listen to all of them: they look for theirs in the field.
  const isLong = isSearched(question) && 'options' in question && question.options.length > fewOptions
  const options =
    question.type === 'yes-no'
      ? words
        ? [words.fill.yes, words.fill.no]
        : []
      : 'options' in question && !isLong
        ? question.options.map(({ label, description, image }: Option) =>
            sentences(label, description, isClosed(question) ? undefined : image?.alt),
          )
        : []
  const before =
    question.type === 'choices'
      ? text?.several
      : question.type === 'matrix'
        ? text?.inEachRow
        : question.type === 'ranking'
          ? text?.toOrder
          : text?.one
  const rows = question.type === 'matrix' ? question.rows.map(({ label }) => label) : []
  const columns = question.type === 'table' ? question.columns.map(({ label }) => label) : []
  const schedule = question.type === 'schedule' ? words?.fill.schedule : undefined
  const scale = scaleOf(question)
  return sentences(
    question.label,
    question.required && !isCalculated(question) ? text?.required : undefined,
    withoutLines(question.help),
    isOpen ? withoutLines(question.moreHelp) : undefined,
    spokenImage(question.image, words),
    spokenVideo(question.video, words),
    ...spokenDocuments(question.documents, words),
    ...calculatedIn(question, words),
    // Its real limit is in the page.
    question.type === 'file' && words ? acceptedText(question, undefined, words.language) : undefined,
    ...(rows.length > 0 ? [text && `${text.rows}:`, ...rows] : []),
    ...(columns.length > 0 ? [text && `${text.columns}:`, ...columns] : []),
    ...(schedule
      ? [schedule.from, schedule.to, `${text?.columns}: ${schedule.day}, ${schedule.start}, ${schedule.end}`]
      : []),
    ...(options.length > 0 ? [before && `${before}:`, ...options] : []),
    isLong ? text?.inAList(question.options.length) : undefined,
    ...(scale && words ? [words.reading.spoken.levels(scale.first, scale.last), endsText(scale, words)] : []),
  )
}

/** What comes out with what has been answered. */
const calculatedIn = (question: Question, words: Words | undefined): string[] => {
  const calculation = calculationOf(question)
  if (!calculation) return []
  if (calculation.canChange) return words ? [words.fill.proposed] : []
  const { answer } = calculation.result ?? {}
  return answer === undefined
    ? words
      ? [words.fill.calculated]
      : []
    : answerLines(question, answer as Answer, words?.language)
}

const spokenImage = (image: Image | undefined, words: Words | undefined) => {
  const alt = image && altOf(image)
  return alt && words ? `${words.reading.spoken.image}: ${alt}` : alt
}
const withoutLines = (written: string | undefined) => written && withoutDashes(written)

const spokenVideo = (video: Video | undefined, words: Words | undefined) =>
  video && (words ? `${words.reading.spoken.video}: ${video.title}` : video.title)

const spokenDocuments = (documents: FormDocument[] = [], words: Words | undefined) => [
  documents.length > 0 && words ? `${words.reading.spoken.documents}:` : undefined,
  ...documents.map(({ title }) => title),
]

/** With something at the end of each one, that is where the voice rests. */
const sentences = (...parts: (string | undefined)[]): string =>
  parts
    .map((part) => part?.trim() ?? '')
    .filter(Boolean)
    .map((part) => (/[.:;!?…]$/.test(part) ? part : `${part}.`))
    .join(' ')

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>

/** One of the device: the others send to another company what they say. As the person speaks, if there is one. */
export function voiceFor<V extends Voice>(voices: V[], language: string, preferred: readonly string[]) {
  // Android writes `es_ES`.
  const tagOf = (voice: V) => voice.lang.replace('_', '-').toLowerCase()
  const primary = language.toLowerCase().split('-')[0]!
  const usable = voices.filter((voice) => voice.localService && tagOf(voice).split('-')[0] === primary)
  const wanted = [language, ...preferred]
    .map((each) => each.toLowerCase())
    .filter((each) => each.includes('-'))
  return (
    wanted.map((each) => usable.find((voice) => tagOf(voice) === each)).find(Boolean) ??
    usable.find((voice) => voice.default) ??
    usable[0]
  )
}

const synthesis = globalThis.speechSynthesis as SpeechSynthesis | undefined
const findVoice = (language: string) =>
  synthesis && voiceFor(synthesis.getVoices(), language, navigator.languages)

// The voices arrive after the page in some browsers.
const watchVoices = (watcher: () => void) => {
  synthesis?.addEventListener?.('voiceschanged', watcher)
  return () => synthesis?.removeEventListener?.('voiceschanged', watcher)
}
export const useCanSpeak = (language: string): boolean =>
  useSyncExternalStore(watchVoices, () => findVoice(language) !== undefined)

let aloud: Piece | undefined
let utterances: SpeechSynthesisUtterance[] = []
const watchers = new Set<() => void>()
const say = (piece: Piece | undefined) => {
  aloud = piece
  for (const each of watchers) each()
}

export function hush(): void {
  utterances = []
  synthesis?.cancel()
  say(undefined)
}

export function speak(pieces: Piece[], language: string): void {
  const voice = findVoice(language)
  if (!synthesis || !voice || pieces.length === 0) return
  hush()
  // They are kept because some browsers forget the ones that nobody has, and then they do not say when they end.
  const all = pieces.map((piece) => {
    const utterance = new SpeechSynthesisUtterance(piece.text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.addEventListener('start', () => utterances === all && say(piece))
    return utterance
  })
  utterances = all
  const end = () => utterances === all && hush()
  all.at(-1)!.addEventListener('end', end)
  for (const each of all) {
    each.addEventListener('error', end)
    synthesis.speak(each)
  }
  say(pieces[0])
}

const watch = (watcher: () => void) => {
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}
/** What is being said now. */
export const useAloud = (): Piece | undefined => useSyncExternalStore(watch, () => aloud)
