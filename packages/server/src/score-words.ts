import { type WordLanguage, wordLanguageOf } from '@kaduforms/core'
import { type InvitationWords, invitationWordsOf } from './invitation-words.ts'

interface Said {
  subject: (title: string) => string
  says: string
}

/** What the email that says that there is a score says. The score is not in it: anybody can be looking at a mailbox. */
export interface ScoreWords extends Pick<InvitationWords, 'locale' | 'otherwise'> {
  ready: Said
  /** Something else is right, and what had been answered has been corrected again. */
  changed: Said
  /** If who has corrected it has written something. */
  hasComments: string
  /** Which one it is. The date comes written. */
  which: (sent: string, number: string) => string
  see: string
  /** For who has an account. */
  needsAccount: string
  /** For who does not. */
  onlyYours: string
  questions: (who: string) => string
}

const words: Record<WordLanguage, Omit<ScoreWords, 'locale' | 'otherwise'>> = {
  es: {
    ready: { subject: (title) => `Ya está tu nota: ${title}`, says: 'Ya puedes ver tu nota.' },
    changed: {
      subject: (title) => `Ha cambiado tu nota: ${title}`,
      says: 'Se ha cambiado una respuesta correcta y tu nota es otra.',
    },
    hasComments: 'También te han escrito comentarios.',
    which: (sent, number) => `Es el cuestionario que enviaste el ${sent}, con el número ${number}.`,
    see: 'Ver mi nota',
    needsAccount: 'Te pedirá que entres con tu cuenta.',
    onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer tu nota y lo que respondiste.',
    questions: (who) => `¿Tienes dudas de tu nota? Contesta a este correo y le llegará a ${who}.`,
  },
  ca: {
    ready: { subject: (title) => `Ja tens la nota: ${title}`, says: 'Ja pots veure la teva nota.' },
    changed: {
      subject: (title) => `Ha canviat la teva nota: ${title}`,
      says: 'S’ha canviat una resposta correcta i la teva nota és una altra.',
    },
    hasComments: 'També t’han escrit comentaris.',
    which: (sent, number) => `És el qüestionari que vas enviar el ${sent}, amb el número ${number}.`,
    see: 'Veure la meva nota',
    needsAccount: 'Et demanarà que entris amb el teu compte.',
    onlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir la teva nota i el que vas respondre.',
    questions: (who) => `Tens dubtes sobre la teva nota? Contesta aquest correu i li arribarà a ${who}.`,
  },
  en: {
    ready: { subject: (title) => `Your score is ready: ${title}`, says: 'You can now see your score.' },
    changed: {
      subject: (title) => `Your score has changed: ${title}`,
      says: 'A correct answer has been changed, and your score is now different.',
    },
    hasComments: 'There are also comments for you.',
    which: (sent, number) => `It is the quiz that you sent on ${sent}, with the number ${number}.`,
    see: 'See my score',
    needsAccount: 'You will have to sign in with your account.',
    onlyYours: 'This link is only yours: anyone who has it can read your score and your answers.',
    questions: (who) => `Any questions about your score? Reply to this email and ${who} will receive it.`,
  },
  eu: {
    ready: { subject: (title) => `Zure nota prest dago: ${title}`, says: 'Orain zure nota ikus dezakezu.' },
    changed: {
      subject: (title) => `Zure nota aldatu da: ${title}`,
      says: 'Erantzun zuzen bat aldatu da, eta zure nota beste bat da orain.',
    },
    hasComments: 'Iruzkinak ere idatzi dizkizute.',
    which: (sent, number) => `Zuk bidalitako galdetegia da. Data: ${sent}. Zenbakia: ${number}.`,
    see: 'Ikusi nire nota',
    needsAccount: 'Zure kontuarekin sartzeko eskatuko dizu.',
    onlyYours: 'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake zure nota eta erantzun zenuena.',
    questions: (who) => `Zalantzarik baduzu zure notari buruz, erantzun mezu honi. Hartzailea: ${who}.`,
  },
  gl: {
    ready: { subject: (title) => `Xa está a túa nota: ${title}`, says: 'Xa podes ver a túa nota.' },
    changed: {
      subject: (title) => `Cambiou a túa nota: ${title}`,
      says: 'Cambiouse unha resposta correcta e a túa nota é outra.',
    },
    hasComments: 'Tamén che escribiron comentarios.',
    which: (sent, number) => `É o cuestionario que enviaches o ${sent}, co número ${number}.`,
    see: 'Ver a miña nota',
    needsAccount: 'Pedirache que entres coa túa conta.',
    onlyYours: 'Esta ligazón é só túa: quen a teña pode ler a túa nota e o que respondiches.',
    questions: (who) => `Tes dúbidas sobre a túa nota? Contesta a este correo e chegaralle a ${who}.`,
  },
}

/** In the language in which it was answered. If it is not one of these, in the one of the form or in Spanish. */
export function scoreWordsOf(language: string, original: string): ScoreWords {
  const found = wordLanguageOf(language, original)
  const { locale, otherwise } = invitationWordsOf(found)
  return { ...words[found], locale, otherwise }
}
