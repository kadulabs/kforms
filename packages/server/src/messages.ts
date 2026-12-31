import { byChange, type Role } from '@kforms/api'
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
}

/** What says that something has arrived, and not what: it would stay in a mailbox, where nobody decides who reads it. */
export function noticeOf(
  { name, slug, title, pending, changes }: Notice,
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
      `Recibes este correo porque en «Personas» está marcado que te avisemos. Para no recibir más, quita la marca en:\n${members}`,
      `Si llegan muchas seguidas, van juntas en un solo correo cada cuarto de hora.`,
      institution,
    ].join('\n\n'),
  }
}

export interface AccessGiven {
  /** Who receives it. Nothing if it has never entered. */
  name: string | null
  role: Role
  /** Who has given it. */
  by: string
  byEmail: string | null
  slug: string
  title: string
  isPublished: boolean
}

/** That somebody can enter in a form, and where. */
export function accessOf(
  { name, role, by, byEmail, slug, title, isPublished }: AccessGiven,
  institution: string,
  publicUrl: string,
) {
  const what = title.trim() ? `«${title.trim()}»` : 'un formulario sin título'
  const mayEdit = role !== 'viewer'
  const canEnter = mayEdit || isPublished
  return {
    subject: `${by} te ha añadido a ${what}`,
    text: [
      name ? `Hola, ${name}:` : 'Hola:',
      `${by} te ha añadido a ${title.trim() ? `${what}, un formulario de Kadu Forms` : what}. ${
        mayEdit
          ? 'Puedes cambiarlo, publicarlo y ver sus respuestas.'
          : `Puedes ver sus respuestas${isPublished ? '' : ' cuando se publique: todavía es un borrador'}.`
      }`,
      `Entra con tu cuenta en:\n${canEnter ? link(publicUrl, slug) : `${publicUrl}/manage`}`,
      ...(byEmail ? [`¿No sabes de qué se trata? Contesta a este correo y le llegará a ${by}.`] : []),
      institution,
    ].join('\n\n'),
    ...(byEmail && { replyTo: { name: by, address: byEmail } }),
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
