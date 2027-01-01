type Part = 'day' | 'month' | 'year'

/** What is read in a form on paper, besides what the form says. The sentences are for who has it in the hand, with a pen. */
export const es = {
  /** What each mark means, before the first question. */
  one: 'Marca sólo una',
  several: 'Puedes marcar varias',
  required: 'Hay que contestarla',
  accept: 'Lo acepto',
  /** At the foot, with its number and how many there are: before, between and after them. */
  sheet: ['Hoja ', ' de ', ''] as [string, string, string],
  /** `marked` are the answers, already together. */
  onlyIf: (number: number, marked: string) => `Responde sólo si en la ${number} has marcado ${marked}.`,
  partIf: (number: number, marked: string) =>
    `Responde esta parte sólo si en la ${number} has marcado ${marked}.`,
  /** They go inside the ones that come next, or alone. */
  goOn: {
    question: (number: number) => `pasa a la ${number}`,
    page: (title: string) => `pasa a «${title}»`,
    end: 'has terminado: no hace falta que sigas',
  },
  ifMarked: (number: number, marked: string, goOn: string) =>
    `Si en la ${number} has marcado ${marked}, ${goOn}.`,
  ifNot: (goOn: string) => `Si no, ${goOn}.`,
  choices: {
    exactly: (total: number) => `Marca ${total}.`,
    atLeast: (total: number) => `Marca ${total} como mínimo.`,
    atMost: (total: number) => `Marca ${total} como mucho.`,
    between: (least: number, most: number) => `Marca entre ${least} y ${most}.`,
    /** «None of the above». */
    alone: (option: string) => `Si marcas ${option}, no marques más.`,
  },
  number: {
    between: (min: string, max: string) => `Un número del ${min} al ${max}.`,
    atLeast: (min: string) => `Un número, ${min} o más.`,
    atMost: (max: string) => `Un número, ${max} o menos.`,
    decimals: (total: number) => `Con ${total} ${total === 1 ? 'decimal' : 'decimales'} como mucho.`,
  },
  /** `1 de marzo de 2027`. */
  days: {
    between: (first: string, last: string) => `Del ${first} al ${last}.`,
    since: (first: string) => `El ${first} o después.`,
    until: (last: string) => `El ${last} o antes.`,
  },
  /** `09:30`. */
  times: {
    between: (first: string, last: string) => `De ${first} a ${last}.`,
    since: (first: string) => `${first} o más tarde.`,
    until: (last: string) => `${last} o más temprano.`,
  },
  /** Under each line, in the order in which they are written. */
  date: [
    ['day', 'día'],
    ['month', 'mes'],
    ['year', 'año'],
  ] as [Part, string][],
  order: (total: number) =>
    total > 2
      ? `Escribe un 1 en la primera, un 2 en la segunda, y así hasta el ${total}.`
      : 'Escribe un 1 en la primera y un 2 en la segunda.',
  attach: (number: number, most: number) =>
    most === 1
      ? `Adjúntalo a estas hojas y escribe en él «Pregunta ${number}».`
      : `Adjúntalos a estas hojas, ${most} como mucho, y escribe en cada uno «Pregunta ${number}».`,
  /** Of a table with sentences. */
  sentence: 'Frase',
  video: 'Vídeo:',
  seenAt: (address: string) => `Puedes verlo en ${address}`,
  said: 'Esto es lo que se dice:',
}
export type PaperWords = typeof es
