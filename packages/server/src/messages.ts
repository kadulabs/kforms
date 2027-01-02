import { byChange, canEdit, type FormState, type ReportReason, type Role } from '@kaduforms/api'
import {
  type Answers,
  answerLines,
  type Form,
  type Page,
  questionsOf,
  seenWith,
  translated,
} from '@kaduforms/core'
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
  /** How many requests have been withdrawn by who had sent them. */
  withdrawn: number
  /** How many people who have sent a request have written about it. */
  messages: number
}

/** What says that something has arrived, and not what: it would stay in a mailbox, where nobody decides who reads it. */
export function noticeOf(
  { name, slug, title, pending, changes, withdrawn, messages }: Notice,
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
  const areSeveral = withdrawn > 1
  const gone = [
    `${pending + changes > 0 ? 'Además, ' : ''}${areSeveral ? `${withdrawn.toLocaleString('es-ES')} personas han` : 'alguien ha'} retirado ${areSeveral ? 'sus solicitudes' : 'su solicitud'} de «${title}».`,
    `Para ver${areSeveral ? 'las' : 'la'}, entra en:\n${link(publicUrl, slug)}?state=withdrawn`,
  ]
  const isOneMessage = messages === 1
  const manyMessages = messages.toLocaleString('es-ES')
  const written = [
    `${pending + changes + withdrawn > 0 ? 'Además, hay' : 'Hay'} ${isOneMessage ? 'un mensaje nuevo' : `${manyMessages} mensajes nuevos`} de quien ha enviado una solicitud de «${title}».`,
    `Para ${isOneMessage ? 'leerlo y contestarlo' : 'leerlos y contestarlos'}, entra en:\n${publicUrl}/to-review?form=${slug}`,
  ]
  const what =
    pending === 1
      ? 'Respuesta nueva'
      : pending > 0
        ? `${many} respuestas nuevas`
        : changes > 0
          ? 'Respuestas cambiadas'
          : withdrawn > 0
            ? areSeveral
              ? 'Solicitudes retiradas'
              : 'Solicitud retirada'
            : isOneMessage
              ? 'Mensaje nuevo'
              : `${manyMessages} mensajes nuevos`
  return {
    subject: `${what} en «${title}»`,
    text: [
      `Hola, ${name}:`,
      ...(pending > 0 ? arrived : []),
      ...(changes > 0 ? changed : []),
      ...(withdrawn > 0 ? gone.map(capital) : []),
      ...(messages > 0 ? written : []),
      `Recibes este correo porque en «Personas» está marcado que te avisemos. Para no recibir más, quita la marca en:\n${members}`,
      `Si llegan muchas seguidas, van juntas en un solo correo cada cuarto de hora.`,
      institution,
    ].join('\n\n'),
  }
}

/** That somebody has asked something. Not what: it can say something of its own. */
export function doubtNoticeOf(
  { name, slug, title, doubts }: { name: string; slug: string; title: string; doubts: number },
  institution: string,
  publicUrl: string,
) {
  const isOne = doubts === 1
  const many = doubts.toLocaleString('es-ES')
  return {
    subject: `${isOne ? 'Duda nueva' : `${many} dudas nuevas`} en «${title}»`,
    text: [
      `Hola, ${name}:`,
      `${isOne ? 'Hay una duda nueva' : `Hay ${many} dudas nuevas`} en «${title}». Puede que quien pregunta espere la respuesta para enviar el formulario.`,
      `Para ${isOne ? 'leerla y responderla' : 'leerlas y responderlas'}, entra en:\n${link(publicUrl, slug)}/doubts`,
      'Recibes este correo porque en «Dudas» está marcado que te avisemos. Para no recibir más, quita la marca en esa misma página.',
      'Si llegan varias seguidas, van juntas en un solo correo cada cuarto de hora.',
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

/** Of who does not see all the submissions. */
const whatIsSeen: Partial<Record<Role, string>> = {
  summary: 'el resumen de sus respuestas',
  partial: 'las respuestas que te tocan',
}

/** That somebody can enter in a form, and where. */
export function accessOf(
  { name, role, by, byEmail, slug, title, isPublished }: AccessGiven,
  institution: string,
  publicUrl: string,
) {
  const what = whatOf({ title })
  const mayEdit = canEdit(role)
  const canEnter = mayEdit || isPublished
  return {
    subject: `${by} te ha añadido a ${what}`,
    text: [
      name ? `Hola, ${name}:` : 'Hola:',
      `${by} te ha añadido a ${title.trim() ? `${what}, un formulario de Kadu Forms` : what}. ${
        mayEdit
          ? 'Puedes cambiarlo, publicarlo y ver sus respuestas.'
          : `Puedes ver ${whatIsSeen[role] ?? 'sus respuestas'}${isPublished ? '' : ' cuando se publique: todavía es un borrador'}.`
      }`,
      `Entra con tu cuenta en:\n${canEnter ? link(publicUrl, slug) : `${publicUrl}/manage`}`,
      ...(byEmail ? [`¿No sabes de qué se trata? Contesta a este correo y le llegará a ${by}.`] : []),
      institution,
    ].join('\n\n'),
    ...(byEmail && { replyTo: { name: by, address: byEmail } }),
  }
}

export interface HandoverNews {
  /** Who receives it. Nothing if it has never entered. */
  name: string | null
  /** Who asks, or who answers. */
  by: string
  byEmail: string | null
  slug: string
  title: string
  isPublished: boolean
  /** Whose it is now. */
  owner: string
  isOfGroup: boolean
  /** What who receives it can do now. */
  role: Role | null
  /** The last day to accept it. */
  until: string
  /** Who has not accepted it. */
  other: string
}

/** What is said of a form that is handed over, to who has to accept it and to who asked it. */
export const handoverMessages = {
  asked: (news: HandoverNews, institution: string, publicUrl: string) => ({
    subject: `${news.by} quiere pasarte ${whatOf(news)}`,
    ...letter(news, institution, [
      `${news.by} quiere que te quedes con ${whatOf(news)}. Si lo aceptas, podrás cambiarlo, ver sus respuestas, eliminarlo y decidir quién más entra.`,
      `Mira de qué se trata y contesta en:\n${publicUrl}/handover/${news.slug}`,
      `Tienes hasta el ${news.until}. Si no contestas, no cambia nada.`,
      ...(news.byEmail ? [`¿Tienes dudas? Contesta a este correo y le llegará a ${news.by}.`] : []),
    ]),
  }),
  accepted: (news: HandoverNews, institution: string, publicUrl: string) => ({
    subject: `${capital(whatOf(news))} ya es de ${ownerOf(news)}`,
    ...letter(news, institution, [
      `${news.by} ha aceptado, y ${whatOf(news)} ya es de ${ownerOf(news)}. Su dirección y sus respuestas siguen igual.`,
      afterwards(news, publicUrl),
    ]),
  }),
  declined: (news: HandoverNews, institution: string, publicUrl: string) => ({
    subject: `${news.by} no se queda con ${whatOf(news)}`,
    ...letter(news, institution, [
      `${news.by} ha dicho que no se queda con ${whatOf(news)}.`,
      stillThere(news, publicUrl),
      ...(news.byEmail ? [`Si contestas a este correo, le llegará a ${news.by}.`] : []),
    ]),
  }),
  expired: (news: HandoverNews, institution: string, publicUrl: string) => ({
    subject: `Nadie ha contestado sobre ${whatOf(news)}`,
    ...letter({ ...news, byEmail: null }, institution, [
      `Pediste pasar ${whatOf(news)} a ${news.other}, y se ha terminado el plazo sin que nadie lo acepte.`,
      stillThere(news, publicUrl),
    ]),
  }),
}

const whatOf = ({ title }: { title: string }) =>
  title.trim() ? `«${title.trim()}»` : 'un formulario sin título'
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const ownerOf = ({ owner, isOfGroup }: HandoverNews) => (isOfGroup ? `«${owner}»` : owner)

const letter = ({ name, by, byEmail }: HandoverNews, institution: string, paragraphs: string[]) => ({
  text: [name ? `Hola, ${name}:` : 'Hola:', ...paragraphs, institution].join('\n\n'),
  ...(byEmail && { replyTo: { name: by, address: byEmail } }),
})

function afterwards({ role, slug, isPublished }: HandoverNews, publicUrl: string) {
  if (!role) return 'Ya no puedes entrar en él, como elegiste.'
  if (canEdit(role)) return `Tú lo puedes seguir editando en:\n${link(publicUrl, slug)}`
  return isPublished
    ? `Tú puedes seguir viendo las respuestas en:\n${link(publicUrl, slug)}`
    : 'Tú podrás ver las respuestas cuando se publique: todavía es un borrador.'
}

const stillThere = (news: HandoverNews, publicUrl: string) =>
  `Sigue siendo ${news.isOfGroup ? `de «${news.owner}»` : 'tuyo'}. Se lo puedes pasar a otra persona en:\n${link(publicUrl, news.slug)}/members`

export interface Reported {
  slug: string
  title: string
  owner: string
  isOfGroup: boolean
  /** The one that is told most. */
  reason: ReportReason
  reports: number
}

const reasons: Record<ReportReason, string> = {
  passwords: 'pide contraseñas, claves o datos del banco',
  impostor: 'se hace pasar por otra persona o por un servicio',
  personal: 'pide datos personales sin decir para qué',
  offensive: 'es ofensivo o hace daño a alguien',
  other: 'otra cosa',
}

/** That somebody finds a form strange, for who runs the installation. What has been written stays here: it can have data of people. */
export function reportedOf(
  { slug, title, owner, isOfGroup, reason, reports }: Reported,
  institution: string,
  publicUrl: string,
) {
  const isOne = reports === 1
  return {
    subject: `Han avisado de «${title}»`,
    text: [
      'Hola:',
      `${isOne ? 'Alguien ha avisado' : `Han avisado ${reports.toLocaleString('es-ES')} veces`} de «${title}», un formulario de ${isOfGroup ? `«${owner}»` : owner}.`,
      `${isOne ? 'El motivo' : 'El motivo que más se repite'}: ${reasons[reason]}.`,
      `Míralo y decide qué hacer en:\n${publicUrl}/reports/${slug}`,
      'Si llegan más avisos de este formulario antes de que alguien lo revise, te escribiremos una vez al día como mucho.',
      `Recibes este correo porque administras los formularios de ${institution}.`,
    ].join('\n\n'),
  }
}

export interface Review {
  /** Who receives it. */
  name: string | null
  slug: string
  title: string
  state: FormState
  submissions: number
  hidesSubmissions: boolean
  /** What who has reviewed it says. */
  message: string | null
}

/** What is said to the owner of a form that who runs the installation has stopped or opened again. Never who told it, nor how many. */
export const reviewMessages = {
  suspended: (review: Review, institution: string, publicUrl: string, contact?: string) => ({
    subject: `Hemos suspendido ${whatOf(review)}`,
    ...decision(review, institution, contact, [
      `Hemos suspendido ${whatOf(review)} mientras lo revisamos. Nadie puede responder hasta que terminemos. ${submissionsOf(review)}`,
      'Lo hacemos cuando alguien nos avisa, y no quiere decir que tenga nada malo.',
      ...(review.message ? [`Quien lo revisa te dice:\n«${review.message}»`] : []),
      `Lo puedes ver y cambiar en:\n${link(publicUrl, review.slug)}`,
      ...(contact
        ? ['¿Tienes dudas, o ya lo has cambiado? Contesta a este correo y lo volvemos a mirar.']
        : []),
    ]),
  }),
  opened: (review: Review, institution: string, publicUrl: string, contact?: string) => ({
    subject: `Hemos terminado de revisar ${whatOf(review)}`,
    ...decision(review, institution, contact, [
      `Hemos terminado de revisar ${whatOf(review)}, y ${review.state === 'open' ? 'vuelve a recibir respuestas' : 'vuelve a estar como lo tenías, sin recibir respuestas'}.`,
      `Está en:\n${link(publicUrl, review.slug)}`,
    ]),
  }),
  closed: (review: Review, institution: string, publicUrl: string, contact?: string) => ({
    subject: `Hemos cerrado ${whatOf(review)}`,
    ...decision(review, institution, contact, [
      `Hemos cerrado ${whatOf(review)}. Nadie puede responder, y no lo puedes volver a abrir. ${submissionsOf(review)}`,
      ...(review.message ? [`El motivo es este:\n«${review.message}»`] : []),
      `Lo puedes ver en:\n${link(publicUrl, review.slug)}`,
      ...(contact ? ['¿Tienes dudas? Contesta a este correo.'] : []),
    ]),
  }),
}

const decision = (
  { name }: Review,
  institution: string,
  contact: string | undefined,
  paragraphs: string[],
) => ({
  text: [name ? `Hola, ${name}:` : 'Hola:', ...paragraphs, institution].join('\n\n'),
  ...(contact && { replyTo: { name: institution, address: contact } }),
})

const submissionsOf = ({ submissions, hidesSubmissions, state }: Review) => {
  if (hidesSubmissions)
    return state === 'suspended'
      ? 'Mientras tanto no puedes ver las respuestas.'
      : 'Tampoco puedes ver las respuestas.'
  if (submissions === 0) return 'No tenía ninguna respuesta.'
  return submissions === 1
    ? 'La respuesta que tenías sigue ahí.'
    : `Tus ${submissions.toLocaleString('es-ES')} respuestas siguen ahí.`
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
