import { byChange } from '@kforms/api'
import {
  type Answers,
  answerLines,
  type Form,
  type Page,
  questionsOf,
  seenWith,
  translated,
} from '@kforms/core'
import { copyWordsOf } from './copy-words.ts'

// What the server writes to people. What it writes in the terminal is next to what checks it.

const link = (publicUrl: string, slug: string) => `${publicUrl}/manage/${slug}`

export interface Notice {
  /** Who receives it. */
  name: string
  slug: string
  title: string
  pending: number
  /** How many times one that was already there has been changed: it can be several times the same one. */
  changes: number
  /** Who has chosen it. */
  owner: string
  isOwner: boolean
}

/** What says that something has arrived, and not what: it would stay in a mailbox, where nobody decides who reads it. */
export function noticeOf(
  { name, slug, title, pending, changes, owner, isOwner }: Notice,
  institution: string,
  publicUrl: string,
) {
  const many = pending.toLocaleString('es-ES')
  const isOne = pending === 1
  const members = `${link(publicUrl, slug)}/members`
  const arrived = [
    `${isOne ? 'Ha llegado una respuesta' : `Han llegado ${many} respuestas`} a «${title}».`,
    `Para leer${isOne ? 'la' : 'las'}, entra en:\n${link(publicUrl, slug)}`,
  ]
  const changed = [
    `${pending > 0 ? 'Además, alguien' : 'Alguien'} ha cambiado lo que había respondido a «${title}».`,
    `Para ver primero las respuestas cambiadas, entra en:\n${link(publicUrl, slug)}?sort=${byChange}`,
  ]
  const what =
    pending === 0 ? 'Respuestas cambiadas' : isOne ? 'Respuesta nueva' : `${many} respuestas nuevas`
  return {
    subject: `${what} en «${title}»`,
    text: [
      `Hola, ${name}:`,
      ...(pending > 0 ? arrived : []),
      ...(changes > 0 ? changed : []),
      isOwner
        ? `Te avisamos porque lo has elegido. Para no recibir estos correos, quita tu aviso en:\n${members}`
        : `Te avisamos porque lo ha elegido ${owner}. Para no recibir estos correos, pídele que quite tu aviso.`,
      `Si llegan muchas seguidas, van juntas en un solo correo cada cuarto de hora.`,
      institution,
    ].join('\n\n'),
  }
}

export interface Copy {
  /** Who receives it. */
  name: string
  number: string
  submittedAt: Date
  changedAt: Date | null
  /** What the owner of the form says to who has answered. */
  message: string | null
  form: Form
  answers: Answers
  /** The one in which it was answered, if the form has several. */
  language: string | null
}

/** What somebody has sent, for itself, in the language in which it answered. */
export function copyOf(
  { name, number, submittedAt, changedAt, message, form: original, answers, language }: Copy,
  institution: string,
  publicUrl: string,
  timeZone: string,
) {
  const form = translated(original, language ?? original.language)
  const words = copyWordsOf(form.language, original.language)
  const written = (date: Date) =>
    date.toLocaleString(words.locale, { dateStyle: 'long', timeStyle: 'short', timeZone })
  const facts = [
    `${words.number}: ${number}`,
    `${words.sentAt}: ${written(submittedAt)}`,
    ...(changedAt ? [`${words.changedAt}: ${written(changedAt)}`] : []),
    ...(form.contact?.trim() ? [`${words.contact}: ${form.contact.trim()}`] : []),
  ]
  const answersOf = (page: Page) =>
    questionsOf([page]).map((question) => {
      const answer = answers[question.id]
      const lines = answer === undefined ? [words.unanswered] : answerLines(question, answer, form.language)
      return [question.label, ...lines.flatMap((line) => line.split('\n')).map((line) => `  ${line}`)].join(
        '\n',
      )
    })
  return {
    subject: words.subject(form.title),
    text: [
      words.hello(name),
      changedAt ? words.changed(form.title) : words.received(form.title),
      ...(message ? [message] : []),
      facts.join('\n'),
      `${words.readAgain}\n${publicUrl}/sent/${number}`,
      words.answers,
      ...seenWith(form, answers).pages.flatMap((page) => [
        ...(page.title.trim() ? [`— ${page.title.trim()} —`] : []),
        ...answersOf(page),
      ]),
      institution,
    ].join('\n\n'),
  }
}

export const trialEmail = (institution: string, publicUrl: string) => ({
  subject: 'Correo de prueba de Kadu Forms',
  text: [`Si lees esto, Kadu Forms ya puede enviar correos.`, `${institution}\n${publicUrl}`].join('\n\n'),
})
