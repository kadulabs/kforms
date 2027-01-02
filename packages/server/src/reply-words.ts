import { type WordLanguage, wordLanguageOf } from '@kaduforms/core'
import { type InvitationWords, invitationWordsOf } from './invitation-words.ts'

/** What there is to tell: that there is a score, that it is now another one, that a request is in another state, that something of it has to be corrected, that somebody has written something for its person, that what it has sent by email has arrived, or that who reviews it has written. */
export type About = 'score' | 'other-score' | 'state' | 'correction' | 'delivery' | 'received' | 'message'

/**
 * What the email that says that there is something to read says. Neither the score, nor what has been decided, nor what
 * there is for its person is in it: anybody can be looking at a mailbox.
 */
interface Words {
  subject: (title: string) => string
  says: string
  /** Which one it is. The date comes written. */
  which: (sent: string, number: string) => string
  see: string
  /** For who does not have an account. */
  onlyYours: string
  /** To who it arrives if it is replied. */
  questions: (who: string) => string
}
interface Shared {
  /** For who has an account. */
  needsAccount: string
  /** If who has corrected it has written something. */
  hasComments: string
  /** Where to ask, if it is not an email. */
  ask: (contact: string) => string
  /** The last day to correct it. */
  until: (day: string) => string
}
export interface ReplyWords extends Words, Shared, Pick<InvitationWords, 'locale' | 'otherwise'> {}

interface OfLanguage extends Shared {
  quiz: Omit<Words, 'subject' | 'says'> & Record<'score' | 'other-score', Pick<Words, 'subject' | 'says'>>
  request: Words
  /** The rest is as in any other request. */
  correction: Pick<Words, 'subject' | 'says' | 'see'>
  /** Its person has sent nothing. */
  delivery: Omit<Words, 'questions'>
  /** It was sent by email. */
  received: Pick<Words, 'subject' | 'says'>
  message: Pick<Words, 'subject' | 'says' | 'see'> & {
    /** If what is replied arrives to the same request. */
    canReply: string
  }
}

const words: Record<WordLanguage, OfLanguage> = {
  es: {
    needsAccount: 'Te pedirá que entres con tu cuenta.',
    hasComments: 'También te han escrito comentarios.',
    ask: (contact) => `¿Tienes dudas? Pregunta aquí: ${contact}`,
    until: (day) => `Puedes hacerlo hasta el ${day}, ese día incluido.`,
    quiz: {
      score: { subject: (title) => `Ya está tu nota: ${title}`, says: 'Ya puedes ver tu nota.' },
      'other-score': {
        subject: (title) => `Ha cambiado tu nota: ${title}`,
        says: 'Se ha cambiado una respuesta correcta y tu nota es otra.',
      },
      which: (sent, number) => `Es el cuestionario que enviaste el ${sent}, con el número ${number}.`,
      see: 'Ver mi nota',
      onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer tu nota y lo que respondiste.',
      questions: (who) => `¿Tienes dudas de tu nota? Contesta a este correo y le llegará a ${who}.`,
    },
    request: {
      subject: (title) => `Hay novedades en tu solicitud: ${title}`,
      says: 'Hay novedades en tu solicitud.',
      which: (sent, number) => `Es la que enviaste el ${sent}, con el número ${number}.`,
      see: 'Ver en qué está',
      onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer lo que pediste y lo que te han dicho.',
      questions: (who) => `¿Tienes dudas? Contesta a este correo y le llegará a ${who}.`,
    },
    correction: {
      subject: (title) => `Tienes que corregir tu solicitud: ${title}`,
      says: 'Para seguir con tu solicitud, tienes que corregir algo.',
      see: 'Ver qué hay que corregir',
    },
    delivery: {
      subject: (title) => `Hay algo para ti: ${title}`,
      says: 'Hay algo para ti, y ya lo puedes leer.',
      which: (written, number) => `Es del ${written}, con el número ${number}.`,
      see: 'Leerlo',
      onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer lo que pone.',
    },
    received: {
      subject: (title) => `Ha llegado tu solicitud: ${title}`,
      says: 'Tu correo ha llegado, y ya es una solicitud.',
    },
    message: {
      subject: (title) => `Te han escrito sobre tu solicitud: ${title}`,
      says: 'Te han escrito sobre tu solicitud.',
      see: 'Verlo y contestar',
      canReply: 'También puedes contestar a este correo.',
    },
  },
  ca: {
    needsAccount: 'Et demanarà que entris amb el teu compte.',
    hasComments: 'També t’han escrit comentaris.',
    ask: (contact) => `Tens dubtes? Pregunta aquí: ${contact}`,
    until: (day) => `Ho pots fer fins al ${day}, aquest dia inclòs.`,
    quiz: {
      score: { subject: (title) => `Ja tens la nota: ${title}`, says: 'Ja pots veure la teva nota.' },
      'other-score': {
        subject: (title) => `Ha canviat la teva nota: ${title}`,
        says: 'S’ha canviat una resposta correcta i la teva nota és una altra.',
      },
      which: (sent, number) => `És el qüestionari que vas enviar el ${sent}, amb el número ${number}.`,
      see: 'Veure la meva nota',
      onlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir la teva nota i el que vas respondre.',
      questions: (who) => `Tens dubtes sobre la teva nota? Contesta aquest correu i li arribarà a ${who}.`,
    },
    request: {
      subject: (title) => `Hi ha novetats a la teva sol·licitud: ${title}`,
      says: 'Hi ha novetats a la teva sol·licitud.',
      which: (sent, number) => `És la que vas enviar el ${sent}, amb el número ${number}.`,
      see: 'Veure com està',
      onlyYours:
        'Aquest enllaç és només teu: qui el tingui pot llegir el que vas demanar i el que t’han dit.',
      questions: (who) => `Tens dubtes? Contesta aquest correu i li arribarà a ${who}.`,
    },
    correction: {
      subject: (title) => `Has de corregir la teva sol·licitud: ${title}`,
      says: 'Per continuar amb la teva sol·licitud, has de corregir alguna cosa.',
      see: 'Veure què cal corregir',
    },
    delivery: {
      subject: (title) => `Hi ha alguna cosa per a tu: ${title}`,
      says: 'Hi ha alguna cosa per a tu, i ja la pots llegir.',
      which: (written, number) => `És del ${written}, amb el número ${number}.`,
      see: 'Llegir-la',
      onlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir el que hi diu.',
    },
    received: {
      subject: (title) => `Ha arribat la teva sol·licitud: ${title}`,
      says: 'El teu correu ha arribat, i ja és una sol·licitud.',
    },
    message: {
      subject: (title) => `T’han escrit sobre la teva sol·licitud: ${title}`,
      says: 'T’han escrit sobre la teva sol·licitud.',
      see: 'Veure-ho i contestar',
      canReply: 'També pots contestar aquest correu.',
    },
  },
  en: {
    needsAccount: 'You will have to sign in with your account.',
    hasComments: 'There are also comments for you.',
    ask: (contact) => `Any questions? Ask here: ${contact}`,
    until: (day) => `You have until the end of ${day}.`,
    quiz: {
      score: { subject: (title) => `Your score is ready: ${title}`, says: 'You can now see your score.' },
      'other-score': {
        subject: (title) => `Your score has changed: ${title}`,
        says: 'A correct answer has been changed, and your score is now different.',
      },
      which: (sent, number) => `It is the quiz that you sent on ${sent}, with the number ${number}.`,
      see: 'See my score',
      onlyYours: 'This link is only yours: anyone who has it can read your score and your answers.',
      questions: (who) => `Any questions about your score? Reply to this email and ${who} will receive it.`,
    },
    request: {
      subject: (title) => `There is news about your request: ${title}`,
      says: 'There is news about your request.',
      which: (sent, number) => `It is the one that you sent on ${sent}, with the number ${number}.`,
      see: 'See how it is going',
      onlyYours:
        'This link is only yours: anyone who has it can read what you asked for and what you have been told.',
      questions: (who) => `Any questions? Reply to this email and ${who} will receive it.`,
    },
    correction: {
      subject: (title) => `Your request needs changes: ${title}`,
      says: 'To go on with your request, you have to correct something.',
      see: 'See what to correct',
    },
    delivery: {
      subject: (title) => `There is something for you: ${title}`,
      says: 'There is something for you, and you can read it now.',
      which: (written, number) => `It is from ${written}, with the number ${number}.`,
      see: 'Read it',
      onlyYours: 'This link is only yours: anyone who has it can read what it says.',
    },
    received: {
      subject: (title) => `Your request has arrived: ${title}`,
      says: 'Your email has arrived, and it is now a request.',
    },
    message: {
      subject: (title) => `You have a message about your request: ${title}`,
      says: 'You have a message about your request.',
      see: 'See it and reply',
      canReply: 'You can also reply to this email.',
    },
  },
  eu: {
    needsAccount: 'Zure kontuarekin sartzeko eskatuko dizu.',
    hasComments: 'Iruzkinak ere idatzi dizkizute.',
    ask: (contact) => `Zalantzarik baduzu, galdetu hemen: ${contact}`,
    until: (day) => `Azken eguna: ${day} (egun hori barne).`,
    quiz: {
      score: { subject: (title) => `Zure nota prest dago: ${title}`, says: 'Orain zure nota ikus dezakezu.' },
      'other-score': {
        subject: (title) => `Zure nota aldatu da: ${title}`,
        says: 'Erantzun zuzen bat aldatu da, eta zure nota beste bat da orain.',
      },
      which: (sent, number) => `Zuk bidalitako galdetegia da. Data: ${sent}. Zenbakia: ${number}.`,
      see: 'Ikusi nire nota',
      onlyYours:
        'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake zure nota eta erantzun zenuena.',
      questions: (who) => `Zalantzarik baduzu zure notari buruz, erantzun mezu honi. Hartzailea: ${who}.`,
    },
    request: {
      subject: (title) => `Berriak daude zure eskaeran: ${title}`,
      says: 'Berriak daude zure eskaeran.',
      which: (sent, number) => `Zuk bidalitakoa da. Data: ${sent}. Zenbakia: ${number}.`,
      see: 'Ikusi nola dagoen',
      onlyYours:
        'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake eskatu zenuena eta esan dizutena.',
      questions: (who) => `Zalantzarik baduzu, erantzun mezu honi. Hartzailea: ${who}.`,
    },
    correction: {
      subject: (title) => `Zure eskaera zuzendu behar duzu: ${title}`,
      says: 'Zure eskaerarekin aurrera egiteko, zerbait zuzendu behar duzu.',
      see: 'Ikusi zer zuzendu behar den',
    },
    delivery: {
      subject: (title) => `Badago zerbait zuretzat: ${title}`,
      says: 'Badago zerbait zuretzat, eta orain irakur dezakezu.',
      which: (written, number) => `Data: ${written}. Zenbakia: ${number}.`,
      see: 'Irakurri',
      onlyYours: 'Esteka hau zurea bakarrik da: daukan edonork irakur dezake hor jartzen duena.',
    },
    received: {
      subject: (title) => `Zure eskaera iritsi da: ${title}`,
      says: 'Zure mezua iritsi da, eta eskaera bat da orain.',
    },
    message: {
      subject: (title) => `Zure eskaerari buruz idatzi dizute: ${title}`,
      says: 'Zure eskaerari buruz idatzi dizute.',
      see: 'Ikusi eta erantzun',
      canReply: 'Mezu honi ere erantzun diezaiokezu.',
    },
  },
  gl: {
    needsAccount: 'Pedirache que entres coa túa conta.',
    hasComments: 'Tamén che escribiron comentarios.',
    ask: (contact) => `Tes dúbidas? Pregunta aquí: ${contact}`,
    until: (day) => `Podes facelo ata o ${day}, ese día incluído.`,
    quiz: {
      score: { subject: (title) => `Xa está a túa nota: ${title}`, says: 'Xa podes ver a túa nota.' },
      'other-score': {
        subject: (title) => `Cambiou a túa nota: ${title}`,
        says: 'Cambiouse unha resposta correcta e a túa nota é outra.',
      },
      which: (sent, number) => `É o cuestionario que enviaches o ${sent}, co número ${number}.`,
      see: 'Ver a miña nota',
      onlyYours: 'Esta ligazón é só túa: quen a teña pode ler a túa nota e o que respondiches.',
      questions: (who) => `Tes dúbidas sobre a túa nota? Contesta a este correo e chegaralle a ${who}.`,
    },
    request: {
      subject: (title) => `Hai novidades na túa solicitude: ${title}`,
      says: 'Hai novidades na túa solicitude.',
      which: (sent, number) => `É a que enviaches o ${sent}, co número ${number}.`,
      see: 'Ver en que está',
      onlyYours: 'Esta ligazón é só túa: quen a teña pode ler o que pediches e o que che dixeron.',
      questions: (who) => `Tes dúbidas? Contesta a este correo e chegaralle a ${who}.`,
    },
    correction: {
      subject: (title) => `Tes que corrixir a túa solicitude: ${title}`,
      says: 'Para seguir coa túa solicitude, tes que corrixir algo.',
      see: 'Ver que hai que corrixir',
    },
    delivery: {
      subject: (title) => `Hai algo para ti: ${title}`,
      says: 'Hai algo para ti, e xa o podes ler.',
      which: (written, number) => `É do ${written}, co número ${number}.`,
      see: 'Lelo',
      onlyYours: 'Esta ligazón é só túa: quen a teña pode ler o que pon.',
    },
    received: {
      subject: (title) => `Chegou a túa solicitude: ${title}`,
      says: 'O teu correo chegou, e xa é unha solicitude.',
    },
    message: {
      subject: (title) => `Escribíronche sobre a túa solicitude: ${title}`,
      says: 'Escribíronche sobre a túa solicitude.',
      see: 'Velo e contestar',
      canReply: 'Tamén podes contestar a este correo.',
    },
  },
}

/** In the language in which it was answered. If it is not one of these, in the one of the form or in Spanish. */
export const canReplyIn = (language: string, original: string) =>
  words[wordLanguageOf(language, original)].message.canReply

export function replyWordsOf(about: About, language: string, original: string): ReplyWords {
  const found = wordLanguageOf(language, original)
  const { locale, otherwise } = invitationWordsOf(found)
  const { quiz, request, correction, delivery, received, message, ...shared } = words[found]
  const own: Record<About, () => Words> = {
    score: () => ({ ...quiz, ...quiz.score }),
    'other-score': () => ({ ...quiz, ...quiz['other-score'] }),
    state: () => request,
    correction: () => ({ ...request, ...correction }),
    delivery: () => ({ ...request, ...delivery }),
    received: () => ({ ...request, ...received }),
    message: () => ({ ...request, ...message }),
  }
  return { ...shared, ...own[about](), locale, otherwise }
}
