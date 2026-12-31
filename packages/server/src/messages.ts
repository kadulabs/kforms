import { type Answers, answerLines, type Form, type Page, questionsOf } from '@kforms/core'

// What the server writes to people. What it writes in the terminal is next to what checks it.

const link = (publicUrl: string, slug: string) => `${publicUrl}/manage/${slug}`

export interface Notice {
  /** Who receives it. */
  name: string
  slug: string
  title: string
  pending: number
  /** Who has chosen it. */
  owner: string
  isOwner: boolean
}

/** What says that something has arrived, and not what: it would stay in a mailbox, where nobody decides who reads it. */
export function noticeOf(
  { name, slug, title, pending, owner, isOwner }: Notice,
  institution: string,
  publicUrl: string,
) {
  const many = pending.toLocaleString('es-ES')
  const isOne = pending === 1
  const members = `${link(publicUrl, slug)}/members`
  return {
    subject: isOne ? `Respuesta nueva en «${title}»` : `${many} respuestas nuevas en «${title}»`,
    text: [
      `Hola, ${name}:`,
      `${isOne ? 'Ha llegado una respuesta' : `Han llegado ${many} respuestas`} a «${title}».`,
      `Para leer${isOne ? 'la' : 'las'}, entra en:\n${link(publicUrl, slug)}`,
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
  /** What the owner of the form says to who has answered. */
  message: string | null
  form: Form
  answers: Answers
}

/** What somebody has sent, for itself. */
export function copyOf(
  { name, number, submittedAt, message, form, answers }: Copy,
  institution: string,
  publicUrl: string,
  timeZone: string,
) {
  const when = submittedAt.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone })
  const answersOf = (page: Page) =>
    questionsOf([page]).map((question) => {
      const answer = answers[question.id]
      const lines = answer === undefined ? ['Sin responder'] : answerLines(question, answer)
      return [question.label, ...lines.flatMap((line) => line.split('\n')).map((line) => `  ${line}`)].join(
        '\n',
      )
    })
  return {
    subject: `Tu respuesta a «${form.title}»`,
    text: [
      `Hola, ${name}:`,
      `Hemos recibido tu respuesta a «${form.title}».`,
      ...(message ? [message] : []),
      `Número: ${number}\nFecha y hora: ${when}${form.contact?.trim() ? `\nContacto: ${form.contact.trim()}` : ''}`,
      `Para volver a leerla, entra en:\n${publicUrl}/sent/${number}`,
      'Esto es lo que has respondido:',
      ...form.pages.flatMap((page) => [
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
