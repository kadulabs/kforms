import type { PaperWords } from './es.ts'

export const gl: PaperWords = {
  one: 'Marca só unha',
  several: 'Podes marcar varias',
  required: 'Hai que contestala',
  accept: 'Acéptoo',
  sheet: ['Folla ', ' de ', ''],
  onlyIf: (number, marked) => `Responde só se na ${number} marcaches ${marked}.`,
  partIf: (number, marked) => `Responde esta parte só se na ${number} marcaches ${marked}.`,
  goOn: {
    question: (number) => `pasa á ${number}`,
    page: (title) => `pasa a «${title}»`,
    end: 'xa remataches: non fai falta que sigas',
  },
  ifMarked: (number, marked, goOn) => `Se na ${number} marcaches ${marked}, ${goOn}.`,
  ifNot: (goOn) => `Se non, ${goOn}.`,
  choices: {
    exactly: (total) => `Marca ${total}.`,
    atLeast: (total) => `Marca ${total} como mínimo.`,
    atMost: (total) => `Marca ${total} como moito.`,
    between: (least, most) => `Marca entre ${least} e ${most}.`,
    alone: (option) => `Se marcas ${option}, non marques máis.`,
  },
  number: {
    between: (min, max) => `Un número do ${min} ao ${max}.`,
    atLeast: (min) => `Un número, ${min} ou máis.`,
    atMost: (max) => `Un número, ${max} ou menos.`,
    decimals: (total) => `Con ${total} ${total === 1 ? 'decimal' : 'decimais'} como moito.`,
  },
  days: {
    between: (first, last) => `Do ${first} ao ${last}.`,
    since: (first) => `O ${first} ou despois.`,
    until: (last) => `O ${last} ou antes.`,
  },
  times: {
    between: (first, last) => `De ${first} a ${last}.`,
    since: (first) => `${first} ou máis tarde.`,
    until: (last) => `${last} ou máis cedo.`,
  },
  date: [
    ['day', 'día'],
    ['month', 'mes'],
    ['year', 'ano'],
  ],
  order: (total) =>
    total > 2
      ? `Escribe un 1 na primeira, un 2 na segunda, e así ata o ${total}.`
      : 'Escribe un 1 na primeira e un 2 na segunda.',
  attach: (number, most) =>
    most === 1
      ? `Achégao a estas follas e escribe nel «Pregunta ${number}».`
      : `Achégaos a estas follas, ${most} como moito, e escribe en cada un «Pregunta ${number}».`,
  sentence: 'Frase',
  video: 'Vídeo:',
  seenAt: (address) => `Podes velo en ${address}`,
  said: 'Isto é o que se di:',
}
