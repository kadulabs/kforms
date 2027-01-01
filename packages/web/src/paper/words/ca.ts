import type { PaperWords } from './es.ts'

export const ca: PaperWords = {
  one: 'Marca’n només una',
  several: 'Pots marcar-ne diverses',
  required: 'Cal contestar-la',
  accept: 'Ho accepto',
  sheet: ['Full ', ' de ', ''],
  needs: {
    marked: (number, answers) => `a la ${number} has marcat ${answers}`,
    written: (number, what) => `a la ${number} has posat ${what}`,
    answered: (number) => `has contestat la ${number}`,
    blank: (number) => `has deixat en blanc la ${number}`,
    number: {
      atLeast: (min) => `${min} o més`,
      atMost: (max) => `${max} o menys`,
      between: (min, max) => `de ${min} a ${max}`,
    },
    date: {
      atLeast: (first) => `el dia ${first} o un de posterior`,
      atMost: (last) => `el dia ${last} o un d’anterior`,
      between: (first, last) => `un dia d’aquest període: ${first} – ${last}`,
    },
    time: {
      atLeast: (first) => `${first} o més tard`,
      atMost: (last) => `${last} o més d’hora`,
      between: (first, last) => `de ${first} a ${last}`,
    },
  },
  onlyIf: (needs) => `Respon només si ${needs}.`,
  partIf: (needs) => `Respon aquesta part només si ${needs}.`,
  readIf: (needs) => `Llegeix això només si ${needs}.`,
  optionsIf: (needs) => `Si ${needs}:`,
  calculated: 'Es calcula amb la resta: la pots deixar en blanc.',
  calculatedOr: 'Si la deixes en blanc, es calcula amb la resta.',
  requiredIf: (needs) => `És obligatòria si ${needs}.`,
  goOn: {
    question: (number) => `passa a la ${number}`,
    page: (title) => `passa a «${title}»`,
    end: 'has acabat: no cal que continuïs',
  },
  goOnIf: (needs, goOn) => `Si ${needs}, ${goOn}.`,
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
  another: {
    today: (days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'dia' : 'dies'} ${days > 0 ? 'després' : 'abans'} del`
      return `${days === 0 ? 'el' : later} dia en què omples aquest full`
    },
    day: (number, days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'dia' : 'dies'} ${days > 0 ? 'després' : 'abans'} del`
      return `${days === 0 ? 'el' : later} dia de la ${number}`
    },
    hour: (number, minutes) => {
      const total = Math.abs(minutes)
      const later = `${total} ${total === 1 ? 'minut' : 'minuts'} ${minutes > 0 ? 'després' : 'abans'} de `
      return `${minutes === 0 ? '' : later}l’hora de la ${number}`
    },
    amount: (number) => `el que posis a la ${number}`,
    since: (when) => `Com a molt aviat, ${when}.`,
    until: (when) => `Com a molt tard, ${when}.`,
    atLeast: (amount) => `Com a mínim, ${amount}.`,
    atMost: (amount) => `Com a màxim, ${amount}.`,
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
  rows: {
    atLeast: (least) => `Emplena ${least} files com a mínim.`,
    atMost: (most) => (most === 1 ? 'Emplena només una fila.' : `Emplena ${most} files com a màxim.`),
    between: (least, most) =>
      least === most ? `Emplena ${most} files.` : `Emplena entre ${least} i ${most} files.`,
    oneOf: (column, options) => `A «${column}», escriu ${options}.`,
    calculated: (columns: string) => `Això es calcula amb la resta, i ho pots deixar en blanc: ${columns}.`,
    more: 'Si et falten files, continua en un altre full.',
  },
  sentence: 'Frase',
  documents: 'A la pàgina del formulari es poden descarregar:',
  video: 'Vídeo:',
  seenAt: (address) => `El pots veure a ${address}`,
  said: 'Això és el que s’hi diu:',
}
