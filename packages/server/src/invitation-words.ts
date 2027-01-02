import { type WordLanguage, wordLanguageOf } from '@kaduforms/core'

/** What the emails to who is invited to answer say, besides what the form and its owner say. What goes between `**` is the most important. */
export interface InvitationWords {
  /** How dates are written. */
  locale: string
  /** Who sends it. */
  from: (owner: string, institution: string) => string
  subject: (title: string) => string
  reminderSubject: (title: string) => string
  /** What is proposed to its owner. */
  message: (owner: string) => string
  reminder: (owner: string) => string
  invites: (owner: string) => string
  reminds: (owner: string) => string
  answer: string
  /** When it can be answered. The dates come written, with its hour if it has to be said. */
  until: (closes: string) => string
  since: (opens: string) => string
  between: (opens: string, closes: string) => string
  at: (day: string, time: string) => string
  otherwise: string
  personal: string
  /** If it is anonymous. */
  personalAnonymous: string
  alreadyAnswered: string
  questions: (owner: string) => string
  noMore: string
  /** To who is in charge of something that has not arrived. */
  remindsWhatIsMissing: (owner: string) => string
  askForIt: (owner: string) => string
  /** Before the list. */
  missing: (total: number) => string
  /** After the ones that are said. */
  more: (total: number) => string
  inCharge: string
  alreadySent: string
}

const words: Record<WordLanguage, InvitationWords> = {
  es: {
    locale: 'es-ES',
    from: (owner, institution) => `${owner}, de ${institution}`,
    subject: (title) => `${title}: te invitamos a responder`,
    reminderSubject: (title) => `Recordatorio: ${title}`,
    message: (owner) => `Hola:\n\nNos gustaría contar con tu respuesta.\n\nGracias,\n${owner}`,
    reminder: (owner) =>
      `Hola:\n\nTodavía estás a tiempo de responder. Nos ayudaría mucho.\n\nGracias,\n${owner}`,
    invites: (owner) => `${owner} te invita a responder.`,
    reminds: (owner) => `${owner} te recuerda que aún puedes responder.`,
    answer: 'Responder',
    until: (closes) => `Puedes responder **hasta el ${closes}**.`,
    since: (opens) => `Puedes responder **desde el ${opens}**.`,
    between: (opens, closes) => `Puedes responder **desde el ${opens} hasta el ${closes}**.`,
    at: (day, time) => `${day} a las ${time}`,
    otherwise: 'Si el botón no va, copia esta dirección:',
    personal: 'Este enlace es sólo para ti. Quien te invita sabrá si has respondido.',
    personalAnonymous:
      'Este enlace es sólo para ti. Quien te invita sabrá cuántas personas han respondido, pero no si tú lo has hecho.',
    alreadyAnswered: 'Si ya respondiste con otro enlace, no tienes que hacer nada.',
    questions: (owner) => `¿Tienes dudas? Contesta a este correo y le llegará a ${owner}.`,
    noMore: 'No quiero más correos de este formulario',
    remindsWhatIsMissing: (owner) => `${owner} te recuerda que falta por enviar algo de lo que te encargas.`,
    askForIt: (owner) =>
      `Hola:\n\nTodavía no nos ha llegado lo que tienes debajo. ¿Nos lo puedes enviar?\n\nGracias,\n${owner}`,
    missing: (total) => (total === 1 ? 'Falta por llegar:' : 'Faltan por llegar:'),
    more: (total) => `Y ${total} más.`,
    inCharge: 'Te llega a ti porque apareces como responsable.',
    alreadySent: 'Si ya lo has enviado, no tienes que hacer nada.',
  },
  ca: {
    locale: 'ca-ES',
    from: (owner, institution) => `${owner}, de ${institution}`,
    subject: (title) => `${title}: et convidem a respondre`,
    reminderSubject: (title) => `Recordatori: ${title}`,
    message: (owner) => `Hola:\n\nEns agradaria comptar amb la teva resposta.\n\nGràcies,\n${owner}`,
    reminder: (owner) => `Hola:\n\nEncara ets a temps de respondre. Ens ajudaria molt.\n\nGràcies,\n${owner}`,
    invites: (owner) => `${owner} et convida a respondre.`,
    reminds: (owner) => `${owner} et recorda que encara pots respondre.`,
    answer: 'Respondre',
    until: (closes) => `Pots respondre **fins al ${closes}**.`,
    since: (opens) => `Pots respondre **a partir del ${opens}**.`,
    between: (opens, closes) => `Pots respondre **des del ${opens} fins al ${closes}**.`,
    at: (day, time) => `${day} a les ${time}`,
    otherwise: 'Si el botó no funciona, copia aquesta adreça:',
    personal: 'Aquest enllaç és només per a tu. Qui et convida sabrà si has respost.',
    personalAnonymous:
      'Aquest enllaç és només per a tu. Qui et convida sabrà quantes persones han respost, però no si tu ho has fet.',
    alreadyAnswered: 'Si ja vas respondre amb un altre enllaç, no has de fer res.',
    questions: (owner) => `Tens dubtes? Contesta aquest correu i li arribarà a ${owner}.`,
    noMore: 'No vull més correus d’aquest formulari',
    remindsWhatIsMissing: (owner) =>
      `${owner} et recorda que falta per enviar una cosa de la qual t’encarregues.`,
    askForIt: (owner) =>
      `Hola:\n\nEncara no ens ha arribat el que tens a sota. Ens ho pots enviar?\n\nGràcies,\n${owner}`,
    missing: (total) => (total === 1 ? 'Falta per arribar:' : 'Falten per arribar:'),
    more: (total) => `I ${total} més.`,
    inCharge: 'T’arriba a tu perquè hi apareixes com a responsable.',
    alreadySent: 'Si ja ho has enviat, no has de fer res.',
  },
  en: {
    locale: 'en-GB',
    from: (owner, institution) => `${owner}, ${institution}`,
    subject: (title) => `${title}: we invite you to answer`,
    reminderSubject: (title) => `Reminder: ${title}`,
    message: (owner) => `Hello:\n\nWe would like to have your answers.\n\nThank you,\n${owner}`,
    reminder: (owner) =>
      `Hello:\n\nThere is still time to answer. It would help us a lot.\n\nThank you,\n${owner}`,
    invites: (owner) => `${owner} invites you to answer.`,
    reminds: (owner) => `${owner} reminds you that you can still answer.`,
    answer: 'Answer',
    until: (closes) => `You can answer **until ${closes}**.`,
    since: (opens) => `You can answer **from ${opens}**.`,
    between: (opens, closes) => `You can answer **from ${opens} until ${closes}**.`,
    at: (day, time) => `${day} at ${time}`,
    otherwise: 'If the button does not work, copy this address:',
    personal: 'This link is only for you. Whoever invites you will know whether you have answered.',
    personalAnonymous:
      'This link is only for you. Whoever invites you will know how many people have answered, but not whether you have.',
    alreadyAnswered: 'If you have already answered with another link, you do not have to do anything.',
    questions: (owner) => `Any questions? Reply to this email and ${owner} will receive it.`,
    noMore: 'I do not want more emails about this form',
    remindsWhatIsMissing: (owner) =>
      `${owner} reminds you that something you are in charge of has not been sent yet.`,
    askForIt: (owner) =>
      `Hello:\n\nWe have not received what you can see below yet. Could you send it?\n\nThank you,\n${owner}`,
    missing: () => 'Still missing:',
    more: (total) => `And ${total} more.`,
    inCharge: 'You receive it because you are listed as the person in charge.',
    alreadySent: 'If you have already sent it, you do not have to do anything.',
  },
  eu: {
    locale: 'eu-ES',
    from: (owner, institution) => `${owner}, ${institution}`,
    subject: (title) => `${title}: erantzutera gonbidatzen zaitugu`,
    reminderSubject: (title) => `Gogorarazpena: ${title}`,
    message: (owner) => `Kaixo:\n\nZure erantzuna jaso nahi genuke.\n\nEskerrik asko,\n${owner}`,
    reminder: (owner) =>
      `Kaixo:\n\nOraindik erantzuteko garaiz zabiltza. Asko lagunduko liguke.\n\nEskerrik asko,\n${owner}`,
    invites: (owner) => `Gonbidapena: ${owner}.`,
    reminds: (owner) => `Oraindik erantzun dezakezu. Gogorarazlea: ${owner}.`,
    answer: 'Erantzun',
    until: (closes) => `Erantzuteko azken eguna: **${closes}**.`,
    since: (opens) => `Erantzuteko lehen eguna: **${opens}**.`,
    between: (opens, closes) => `Erantzuteko epea: **${opens} – ${closes}**.`,
    at: (day, time) => `${day}, ${time}`,
    otherwise: 'Botoiak ez badu funtzionatzen, kopiatu helbide hau:',
    personal: 'Esteka hau zuretzat bakarrik da. Gonbidatu zaituenak erantzun duzun jakingo du.',
    personalAnonymous:
      'Esteka hau zuretzat bakarrik da. Gonbidatu zaituenak zenbat pertsonak erantzun duten jakingo du, baina ez zuk erantzun duzun.',
    alreadyAnswered: 'Beste esteka batekin erantzun baduzu, ez duzu ezer egin behar.',
    questions: (owner) => `Zalantzarik baduzu, erantzun mezu honi. Hartzailea: ${owner}.`,
    noMore: 'Ez dut formulario honen mezu gehiagorik nahi',
    remindsWhatIsMissing: (owner) => `Zure ardurapeko zerbait bidaltzeko falta da. Gogorarazlea: ${owner}.`,
    askForIt: (owner) =>
      `Kaixo:\n\nBehean agertzen dena oraindik ez zaigu iritsi. Bidaliko diguzu?\n\nEskerrik asko,\n${owner}`,
    missing: (total) => (total === 1 ? 'Iristeko falta da:' : 'Iristeko falta dira:'),
    more: (total) => `Eta beste ${total}.`,
    inCharge: 'Zuri iritsi zaizu arduradun gisa agertzen zarelako.',
    alreadySent: 'Dagoeneko bidali baduzu, ez duzu ezer egin behar.',
  },
  gl: {
    locale: 'gl-ES',
    from: (owner, institution) => `${owner}, de ${institution}`,
    subject: (title) => `${title}: convidámoste a responder`,
    reminderSubject: (title) => `Recordatorio: ${title}`,
    message: (owner) => `Ola:\n\nGustaríanos contar coa túa resposta.\n\nGrazas,\n${owner}`,
    reminder: (owner) => `Ola:\n\nAínda estás a tempo de responder. Axudaríanos moito.\n\nGrazas,\n${owner}`,
    invites: (owner) => `${owner} convídate a responder.`,
    reminds: (owner) => `${owner} lémbrache que aínda podes responder.`,
    answer: 'Responder',
    until: (closes) => `Podes responder **ata o ${closes}**.`,
    since: (opens) => `Podes responder **desde o ${opens}**.`,
    between: (opens, closes) => `Podes responder **desde o ${opens} ata o ${closes}**.`,
    at: (day, time) => `${day} ás ${time}`,
    otherwise: 'Se o botón non funciona, copia este enderezo:',
    personal: 'Esta ligazón é só para ti. Quen te convida saberá se respondiches.',
    personalAnonymous:
      'Esta ligazón é só para ti. Quen te convida saberá cantas persoas responderon, pero non se ti o fixeches.',
    alreadyAnswered: 'Se xa respondiches con outra ligazón, non tes que facer nada.',
    questions: (owner) => `Tes dúbidas? Contesta a este correo e chegaralle a ${owner}.`,
    noMore: 'Non quero máis correos deste formulario',
    remindsWhatIsMissing: (owner) => `${owner} lémbrache que falta por enviar algo do que te encargas.`,
    askForIt: (owner) =>
      `Ola:\n\nAínda non nos chegou o que tes debaixo. Pódesnolo enviar?\n\nGrazas,\n${owner}`,
    missing: (total) => (total === 1 ? 'Falta por chegar:' : 'Faltan por chegar:'),
    more: (total) => `E ${total} máis.`,
    inCharge: 'Chégache a ti porque apareces como responsable.',
    alreadySent: 'Se xa o enviaches, non tes que facer nada.',
  },
}

/** In the language in which the form was written. If it is not one of these, in Spanish. */
export const invitationWordsOf = (language: string): InvitationWords =>
  words[wordLanguageOf(language, language)]
