import {
  acceptedText,
  type Block,
  type Image,
  type Option,
  type Question,
  scaleOf,
  type Video,
  withoutDashes,
} from '@kforms/core'
import { useSyncExternalStore } from 'react'
import { altOf } from '../fill/alt.ts'
import { endsText } from '../fill/ends.ts'
import { messages } from '../messages.ts'

// To hear what a page says, with the voices of the device.

const text = messages.reading.spoken

/** What is said without stopping. */
export interface Piece {
  block: string
  /** The one that it is about, if it is of one. */
  question?: string
  text: string
}

/** A block of a form, from the beginning to the end. Before the first one, what is above it in the page. */
export const spoken = (
  { id: block, title, description, image, video, questions }: Block,
  before: (string | undefined)[] = [],
): Piece[] =>
  [
    { block, text: sentences(...before) },
    { block, text: sentences(title, withoutLines(description), spokenImage(image), spokenVideo(video)) },
    ...questions.map((question) => ({ block, question: question.id, text: spokenQuestion(question) })),
  ].filter((piece) => piece.text !== '')

function spokenQuestion(question: Question): string {
  const options =
    question.type === 'yes-no'
      ? [messages.fill.yes, messages.fill.no]
      : 'options' in question
        ? question.options.map(({ label, description, image }: Option) =>
            sentences(label, description, isClosed(question) ? undefined : image?.alt),
          )
        : []
  const before =
    question.type === 'choices'
      ? text.several
      : question.type === 'matrix'
        ? text.inEachRow
        : question.type === 'ranking'
          ? text.toOrder
          : text.one
  const rows = question.type === 'matrix' ? question.rows.map(({ label }) => label) : []
  const scale = scaleOf(question)
  return sentences(
    question.label,
    question.required ? text.required : undefined,
    withoutLines(question.help),
    spokenImage(question.image),
    spokenVideo(question.video),
    // Its real limit is in the page.
    question.type === 'file' ? acceptedText(question) : undefined,
    ...(rows.length > 0 ? [`${text.rows}:`, ...rows] : []),
    ...(options.length > 0 ? [`${before}:`, ...options] : []),
    ...(scale ? [text.levels(scale.first, scale.last), endsText(scale)] : []),
  )
}

const spokenImage = (image: Image | undefined) => {
  const alt = image && altOf(image)
  return alt ? `${text.image}: ${alt}` : undefined
}
const withoutLines = (written: string | undefined) => written && withoutDashes(written)

const spokenVideo = (video: Video | undefined) => video && `${text.video}: ${video.title}`

/** Its images are not seen. */
const isClosed = (question: Question) => question.type === 'choice' && question.dropdown === true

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
