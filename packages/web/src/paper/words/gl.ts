import type { PaperWords } from './es.ts'

export const gl: PaperWords = {
  one: 'Marca só unha',
  several: 'Podes marcar varias',
  required: 'Hai que contestala',
  accept: 'Acéptoo',
  sheet: ['Folla ', ' de ', ''],
  needs: {
    marked: (number, answers) => `na ${number} marcaches ${answers}`,
    written: (number, what) => `na ${number} puxeches ${what}`,
    answered: (number) => `contestaches a ${number}`,
    blank: (number) => `deixaches en branco a ${number}`,
    number: {
      atLeast: (min) => `${min} ou máis`,
      atMost: (max) => `${max} ou menos`,
      between: (min, max) => `de ${min} a ${max}`,
    },
    date: {
      atLeast: (first) => `o ${first} ou un día despois`,
      atMost: (last) => `o ${last} ou un día antes`,
      between: (first, last) => `un día do ${first} ao ${last}`,
    },
    time: {
      atLeast: (first) => `${first} ou máis tarde`,
      atMost: (last) => `${last} ou máis cedo`,
      between: (first, last) => `de ${first} a ${last}`,
    },
  },
  onlyIf: (needs) => `Responde só se ${needs}.`,
  partIf: (needs) => `Responde esta parte só se ${needs}.`,
  readIf: (needs) => `Le isto só se ${needs}.`,
  optionsIf: (needs) => `Se ${needs}:`,
  calculated: 'Calcúlase co resto: pódela deixar en branco.',
  calculatedOr: 'Se a deixas en branco, calcúlase co resto.',
  requiredIf: (needs) => `É obrigatoria se ${needs}.`,
  goOn: {
    question: (number) => `pasa á ${number}`,
    page: (title) => `pasa a «${title}»`,
    end: 'xa remataches: non fai falta que sigas',
  },
  goOnIf: (needs, goOn) => `Se ${needs}, ${goOn}.`,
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
  another: {
    today: (days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'día' : 'días'} ${days > 0 ? 'despois' : 'antes'} do`
      return `${days === 0 ? 'o' : later} día en que enches esta folla`
    },
    day: (number, days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'día' : 'días'} ${days > 0 ? 'despois' : 'antes'} do`
      return `${days === 0 ? 'o' : later} día da ${number}`
    },
    hour: (number, minutes) => {
      const total = Math.abs(minutes)
      const later = `${total} ${total === 1 ? 'minuto' : 'minutos'} ${minutes > 0 ? 'despois' : 'antes'} d`
      return `${minutes === 0 ? '' : later}a hora da ${number}`
    },
    amount: (number) => `o que poñas na ${number}`,
    since: (when) => `Como moi cedo, ${when}.`,
    until: (when) => `Como moi tarde, ${when}.`,
    atLeast: (amount) => `Como mínimo, ${amount}.`,
    atMost: (amount) => `Como máximo, ${amount}.`,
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
  rows: {
    atLeast: (least) => `Enche ${least} filas como mínimo.`,
    atMost: (most) => (most === 1 ? 'Enche só unha fila.' : `Enche ${most} filas como moito.`),
    between: (least, most) =>
      least === most ? `Enche ${most} filas.` : `Enche entre ${least} e ${most} filas.`,
    oneOf: (column, options) => `En «${column}», escribe ${options}.`,
    calculated: (columns: string) => `Isto calcúlase co resto, e pódelo deixar en branco: ${columns}.`,
    more: 'Se che faltan filas, segue noutra folla.',
  },
  sentence: 'Frase',
  documents: 'Na páxina do formulario pódense descargar:',
  video: 'Vídeo:',
  seenAt: (address) => `Podes velo en ${address}`,
  said: 'Isto é o que se di:',
}
