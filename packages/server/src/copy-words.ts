import { type WordLanguage, wordLanguageOf } from '@kaduforms/core'

/** What a copy of what somebody has sent says, besides what the form says. */
interface CopyWords {
  /** How dates are written. */
  locale: string
  subject: (title: string) => string
  hello: (name: string) => string
  received: (title: string) => string
  changed: (title: string) => string
  number: string
  sentAt: string
  changedAt: string
  contact: string
  readAgain: string
  answers: string
  unanswered: string
}

const words: Record<WordLanguage, CopyWords> = {
  es: {
    locale: 'es-ES',
    subject: (title) => `Tu respuesta a «${title}»`,
    hello: (name) => `Hola, ${name}:`,
    received: (title) => `Hemos recibido tu respuesta a «${title}».`,
    changed: (title) => `Has cambiado tu respuesta a «${title}». Vale esta, y no la anterior.`,
    number: 'Número',
    sentAt: 'Fecha y hora',
    changedAt: 'Cambiada',
    contact: 'Contacto',
    readAgain: 'Para volver a leerla, entra en:',
    answers: 'Esto es lo que has respondido:',
    unanswered: 'Sin responder',
  },
  ca: {
    locale: 'ca-ES',
    subject: (title) => `La teva resposta a «${title}»`,
    hello: (name) => `Hola, ${name}:`,
    received: (title) => `Hem rebut la teva resposta a «${title}».`,
    changed: (title) => `Has canviat la teva resposta a «${title}». Val aquesta, i no l’anterior.`,
    number: 'Número',
    sentAt: 'Data i hora',
    changedAt: 'Canviada',
    contact: 'Contacte',
    readAgain: 'Per tornar-la a llegir, entra a:',
    answers: 'Això és el que has respost:',
    unanswered: 'Sense respondre',
  },
  en: {
    locale: 'en-GB',
    subject: (title) => `Your answers to “${title}”`,
    hello: (name) => `Hello, ${name}:`,
    received: (title) => `We have received your answers to “${title}”.`,
    changed: (title) =>
      `You have changed your answers to “${title}”. These are the ones that count, not the earlier ones.`,
    number: 'Number',
    sentAt: 'Date and time',
    changedAt: 'Changed',
    contact: 'Contact',
    readAgain: 'To read them again, go to:',
    answers: 'This is what you answered:',
    unanswered: 'Not answered',
  },
  eu: {
    locale: 'eu-ES',
    subject: (title) => `Zure erantzuna: «${title}»`,
    hello: (name) => `Kaixo, ${name}:`,
    received: (title) => `Zure erantzuna jaso dugu: «${title}».`,
    changed: (title) => `Zure erantzuna aldatu duzu: «${title}». Hau da balio duena, eta ez aurrekoa.`,
    number: 'Zenbakia',
    sentAt: 'Data eta ordua',
    changedAt: 'Aldatuta',
    contact: 'Kontaktua',
    readAgain: 'Berriro irakurtzeko, sartu hemen:',
    answers: 'Hau da erantzun duzuna:',
    unanswered: 'Erantzun gabe',
  },
  gl: {
    locale: 'gl-ES',
    subject: (title) => `A túa resposta a «${title}»`,
    hello: (name) => `Ola, ${name}:`,
    received: (title) => `Recibimos a túa resposta a «${title}».`,
    changed: (title) => `Cambiaches a túa resposta a «${title}». Vale esta, e non a anterior.`,
    number: 'Número',
    sentAt: 'Data e hora',
    changedAt: 'Cambiada',
    contact: 'Contacto',
    readAgain: 'Para volver lela, entra en:',
    answers: 'Isto é o que respondiches:',
    unanswered: 'Sen responder',
  },
}

/** In the language of the form. If it is not one of these, in the one in which it was written. */
export const copyWordsOf = (language: string, original: string): CopyWords =>
  words[wordLanguageOf(language, original)]
