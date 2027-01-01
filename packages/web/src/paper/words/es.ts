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
  /** What has to be true, to go after «si». Several go together with «y» or with «o». */
  needs: {
    marked: (number: number, answers: string) => `en la ${number} has marcado ${answers}`,
    written: (number: number, what: string) => `en la ${number} has puesto ${what}`,
    answered: (number: number) => `has contestado la ${number}`,
    blank: (number: number) => `has dejado en blanco la ${number}`,
    number: {
      atLeast: (min: string) => `${min} o más`,
      atMost: (max: string) => `${max} o menos`,
      between: (min: string, max: string) => `de ${min} a ${max}`,
    },
    /** `1 de marzo de 2027`. */
    date: {
      atLeast: (first: string) => `el ${first} o un día después`,
      atMost: (last: string) => `el ${last} o un día antes`,
      between: (first: string, last: string) => `un día del ${first} al ${last}`,
    },
    /** `09:30`. */
    time: {
      atLeast: (first: string) => `${first} o más tarde`,
      atMost: (last: string) => `${last} o más temprano`,
      between: (first: string, last: string) => `de ${first} a ${last}`,
    },
  },
  onlyIf: (needs: string) => `Responde sólo si ${needs}.`,
  partIf: (needs: string) => `Responde esta parte sólo si ${needs}.`,
  /** The same, if there is nothing to answer in it. */
  readIf: (needs: string) => `Lee esto sólo si ${needs}.`,
  /** Over the options that only somebody can mark. */
  optionsIf: (needs: string) => `Si ${needs}:`,
  calculated: 'Se calcula con lo demás: la puedes dejar en blanco.',
  /** The same, when another thing can be written. */
  calculatedOr: 'Si la dejas en blanco, se calcula con lo demás.',
  requiredIf: (needs: string) => `Es obligatoria si ${needs}.`,
  /** They go inside the ones that come next, or alone. */
  goOn: {
    question: (number: number) => `pasa a la ${number}`,
    page: (title: string) => `pasa a «${title}»`,
    end: 'has terminado: no hace falta que sigas',
  },
  goOnIf: (needs: string, goOn: string) => `Si ${needs}, ${goOn}.`,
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
  /** When the limit is what has been answered in another question, or the day when it is filled in. */
  another: {
    today: (days: number) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'día' : 'días'} ${days > 0 ? 'después' : 'antes'} del`
      return `${days === 0 ? 'el' : later} día en que rellenas esta hoja`
    },
    day: (number: number, days: number) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'día' : 'días'} ${days > 0 ? 'después' : 'antes'} del`
      return `${days === 0 ? 'el' : later} día de la ${number}`
    },
    hour: (number: number, minutes: number) => {
      const total = Math.abs(minutes)
      const later = `${total} ${total === 1 ? 'minuto' : 'minutos'} ${minutes > 0 ? 'después' : 'antes'} de `
      return `${minutes === 0 ? '' : later}la hora de la ${number}`
    },
    amount: (number: number) => `lo que pongas en la ${number}`,
    since: (when: string) => `Como pronto, ${when}.`,
    until: (when: string) => `Como tarde, ${when}.`,
    atLeast: (amount: string) => `Como mínimo, ${amount}.`,
    atMost: (amount: string) => `Como máximo, ${amount}.`,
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
  /** Of a table that is filled in. */
  rows: {
    atLeast: (least: number) => `Rellena ${least} filas como mínimo.`,
    atMost: (most: number) => (most === 1 ? 'Rellena sólo una fila.' : `Rellena ${most} filas como mucho.`),
    between: (least: number, most: number) =>
      least === most ? `Rellena ${most} filas.` : `Rellena entre ${least} y ${most} filas.`,
    /** What can be written in a column. */
    oneOf: (column: string, options: string) => `En «${column}», escribe ${options}.`,
    /** The columns that nobody has to write. */
    calculated: (columns: string) => `Esto se calcula con lo demás, y lo puedes dejar en blanco: ${columns}.`,
    more: 'Si te faltan filas, sigue en otra hoja.',
  },
  /** Of a table with sentences. */
  sentence: 'Frase',
  /** Before the ones that a question, or a block, gives to download. */
  documents: 'En la página del formulario se pueden descargar:',
  video: 'Vídeo:',
  seenAt: (address: string) => `Puedes verlo en ${address}`,
  said: 'Esto es lo que se dice:',
}
export type PaperWords = typeof es
