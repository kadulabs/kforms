import type { PaperWords } from './es.ts'

export const ca: PaperWords = {
  one: 'Marca’n només una',
  several: 'Pots marcar-ne diverses',
  required: 'Cal contestar-la',
  accept: 'Ho accepto',
  sheet: ['Full ', ' de ', ''],
  onlyIf: (number, marked) => `Respon només si a la ${number} has marcat ${marked}.`,
  partIf: (number, marked) => `Respon aquesta part només si a la ${number} has marcat ${marked}.`,
  goOn: {
    question: (number) => `passa a la ${number}`,
    page: (title) => `passa a «${title}»`,
    end: 'has acabat: no cal que continuïs',
  },
  ifMarked: (number, marked, goOn) => `Si a la ${number} has marcat ${marked}, ${goOn}.`,
  ifNot: (goOn) => `Si no, ${goOn}.`,
  choices: {
    exactly: (total) => `Marca’n ${total}.`,
    atLeast: (total) => `Marca’n ${total} com a mínim.`,
    atMost: (total) => `Marca’n ${total} com a màxim.`,
    between: (least, most) => `Marca’n entre ${least} i ${most}.`,
    alone: (option) => `Si marques ${option}, no en marquis cap més.`,
  },
  number: {
    between: (min, max) => `Un nombre entre ${min} i ${max}.`,
    atLeast: (min) => `Un nombre, ${min} o més.`,
    atMost: (max) => `Un nombre, ${max} o menys.`,
    decimals: (total) => `Amb ${total} ${total === 1 ? 'decimal' : 'decimals'} com a màxim.`,
  },
  days: {
    between: (first, last) => `Entre aquestes dates: ${first} i ${last}.`,
    since: (first) => `Aquesta data o una de posterior: ${first}.`,
    until: (last) => `Aquesta data o una d’anterior: ${last}.`,
  },
  times: {
    between: (first, last) => `De ${first} a ${last}.`,
    since: (first) => `${first} o més tard.`,
    until: (last) => `${last} o més d’hora.`,
  },
  date: [
    ['day', 'dia'],
    ['month', 'mes'],
    ['year', 'any'],
  ],
  order: (total) =>
    total > 2
      ? `Escriu un 1 a la primera, un 2 a la segona, i així fins al ${total}.`
      : 'Escriu un 1 a la primera i un 2 a la segona.',
  attach: (number, most) =>
    most === 1
      ? `Adjunta’l a aquests fulls i escriu-hi «Pregunta ${number}».`
      : `Adjunta’ls a aquests fulls, ${most} com a màxim, i escriu a cadascun «Pregunta ${number}».`,
  sentence: 'Frase',
  video: 'Vídeo:',
  seenAt: (address) => `El pots veure a ${address}`,
  said: 'Això és el que s’hi diu:',
}
