import { type WordLanguage, wordLanguageOf } from '@kaduforms/core'
import { replyWordsOf, type ReplyWords } from './reply-words.ts'

/** What the email with the answer to what somebody has asked says. */
interface Own {
  subject: (title: string) => string
  says: string
  /** Before what was asked. What it is about can have no name. */
  asked: (about: string | undefined) => string
  answer: string
  openForm: string
  /** To read it with its account. */
  seeOwn: string
}
export interface DoubtWords
  extends Own, Pick<ReplyWords, 'locale' | 'otherwise' | 'questions' | 'ask' | 'needsAccount'> {}

const words: Record<WordLanguage, Own> = {
  es: {
    subject: (title) => `Respuesta a tu duda: ${title}`,
    says: 'Han respondido a tu duda.',
    asked: (about) => (about ? `Preguntaste sobre «${about}»:` : 'Preguntaste:'),
    answer: 'Respuesta:',
    openForm: 'Abrir el formulario',
    seeOwn: 'Ver mis dudas',
  },
  ca: {
    subject: (title) => `Resposta al teu dubte: ${title}`,
    says: 'Han respost el teu dubte.',
    asked: (about) => (about ? `Vas preguntar sobre «${about}»:` : 'Vas preguntar:'),
    answer: 'Resposta:',
    openForm: 'Obrir el formulari',
    seeOwn: 'Veure els meus dubtes',
  },
  en: {
    subject: (title) => `Answer to your question: ${title}`,
    says: 'Your question has been answered.',
    asked: (about) => (about ? `You asked about “${about}”:` : 'You asked:'),
    answer: 'Answer:',
    openForm: 'Open the form',
    seeOwn: 'See my questions',
  },
  eu: {
    subject: (title) => `Zure zalantzaren erantzuna: ${title}`,
    says: 'Zure zalantzari erantzun diote.',
    asked: (about) => (about ? `Honi buruz galdetu zenuen: «${about}»` : 'Hau galdetu zenuen:'),
    answer: 'Erantzuna:',
    openForm: 'Ireki formularioa',
    seeOwn: 'Ikusi nire zalantzak',
  },
  gl: {
    subject: (title) => `Resposta á túa dúbida: ${title}`,
    says: 'Responderon á túa dúbida.',
    asked: (about) => (about ? `Preguntaches sobre «${about}»:` : 'Preguntaches:'),
    answer: 'Resposta:',
    openForm: 'Abrir o formulario',
    seeOwn: 'Ver as miñas dúbidas',
  },
}

/** In the language in which it was asked. If it is not one of these, in the one of the form or in Spanish. */
export function doubtWordsOf(language: string, original: string): DoubtWords {
  const { locale, otherwise, questions, ask, needsAccount } = replyWordsOf('state', language, original)
  return {
    ...words[wordLanguageOf(language, original)],
    locale,
    otherwise,
    questions,
    ask,
    needsAccount,
  }
}
