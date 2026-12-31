const locale = 'es-ES'
const number = (total: number) => total.toLocaleString(locale)

/** What is read in the charts of some results, and in the page of the ones that are published. */
export const es = {
  language: 'es',
  locale,
  count: (total: number) => `${number(total)} ${total === 1 ? 'respuesta' : 'respuestas'}`,
  percent: (amount: string) => `${amount}\u00a0%`,
  /** Short, for what goes under a column. */
  month: (date: Date): string => date.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }),
  option: 'Opción',
  answers: 'Respuestas',
  percentage: 'Porcentaje',
  several: 'Se podían marcar varias: los porcentajes pueden sumar más de 100.',
  gone: '(ya no está)',
  level: 'Nivel',
  ofLevels: (last: number, answered: number) => (answered === 1 ? `de ${last}` : `de ${last}, de media`),
  mark: 'Nota',
  score: 'Índice,',
  scoreRange: 'de −100 a 100',
  group: 'Grupo',
  groups: {
    detractors: { name: 'Detractores', marks: '0 a 6' },
    passives: { name: 'Pasivos', marks: '7 y 8' },
    promoters: { name: 'Promotores', marks: '9 y 10' },
  },
  aboutScore:
    'El índice es el porcentaje de promotores menos el de detractores. Por encima de 0, son más quienes lo recomiendan.',
  fewForScore: 'Con tan pocas respuestas, todavía dice poco.',
  aboutPlaces: 'El puesto medio en el que se ha colocado cada una. Arriba, las que han quedado antes.',
  place: 'Puesto',
  ordinal: (place: number) => `${place}.º`,
  average: 'Media',
  row: 'Fila',
  people: 'Personas',
  unitOfPeople: (count: number): string => (count === 1 ? 'persona' : 'personas'),
  others: 'Otras que ya no están',
  value: 'Valor',
  onAverage: 'de media',
  median: 'Mediana',
  min: 'Mínimo',
  max: 'Máximo',
  range: (from: string, to: string) => `De ${from} a ${to}`,
  upTo: (to: string) => `Hasta ${to}`,
  orMore: (from: string) => `${from} o más`,
  eachBegins: 'Debajo de cada columna, el número en el que empieza.',
  date: 'Fecha',
  from: 'Desde',
  to: 'Hasta',
  units: {
    day: { heading: 'Día' },
    week: { heading: 'Semana del' },
    month: { heading: 'Mes' },
    year: { heading: 'Año' },
  },
  /** A day, or a month or a year. */
  before: (when: string, isDay: boolean) => `Antes ${isDay ? 'del' : 'de'} ${when}`,
  since: (when: string, isDay: boolean) => `Desde ${isDay ? 'el ' : ''}${when}`,
  noDays: 'Con estas fechas no se puede enseñar nada sin decir la de una persona.',
  time: 'Hora',
  eachTime: 'Debajo de cada columna, la hora en la que empieza.',
  untilTime: (time: string) => `${time} o antes`,
  sinceTime: (time: string) => `${time} o después`,
  noTimes: 'Con estas horas no se puede enseñar nada sin decir la de una persona.',
  eachWeek: 'Cada columna es una semana, desde el lunes.',
  eachMonth: (year: string | undefined) =>
    year ? `Cada columna es un mes de ${year}.` : 'Cada columna es un mes.',
  /** Of a questionnaire. */
  quiz: {
    title: 'Las notas',
    scores: 'Reparto de las notas',
    score: 'Nota',
    /** After the average one. */
    of: (most: string) => `de ${most}, de media`,
    ofShare: 'de los puntos, de media',
    lowest: 'Más baja',
    highest: 'Más alta',
    /** With one of the columns, as an example. */
    eachColumn: (from: string, to: string) =>
      `Debajo de cada columna, la nota en la que empieza: en la de ${from} están de ${from} a ${to}.`,
    hits: 'Aciertos de cada pregunta',
    onlyCorrected: 'De las que corrige una persona, sólo cuentan las que ya están corregidas.',
    question: 'Pregunta',
    verdicts: { right: 'Acertada', partly: 'En parte', wrong: 'No acertada', blank: 'Sin responder' },
    right: 'Correcta',
    rightIs: (name: string) => `Correcta: ${name}`,
    /** «Vale de 4,1 a 4,3.» */
    range: (range: string) => `Vale ${range}.`,
    order: (order: string) => `El orden correcto es ${order}.`,
  },
  untold: {
    few: 'menos de 3',
    kept: 'no se dice',
    legend: 'No se dice',
    /** Under some options. */
    why: '«No se dice» porque, restando, se sabría cuántas son las otras.',
    /** After the sign with which it is seen. */
    sign: 'significa menos de 3 respuestas, o un número con el que se podrían calcular.',
  },
  page: {
    title: 'Resultados',
    /** Before how many answers there are, and after them, from when to when. */
    of: 'Resultados de',
    period: (start: string, end: string) => (start === end ? `, del ${end}` : `, del ${start} al ${end}`),
    why: 'Donde hay menos de 3 respuestas no se da el número, para que nadie pueda saber quién ha respondido.',
    ask: '¿Preguntas?',
    writeTo: 'Escribe a',
    publishedOn: (day: string) => `Publicados el ${day}.`,
    /** Before and after the name of the university. */
    whose: ['Son de', ', y no de la web en la que estás.'] as [string, string],
    retired: {
      title: 'Estos resultados ya no están publicados',
      detail: 'Quien los publicó los ha retirado.',
      ask: 'Si los necesitas, escribe a',
    },
  },
}
export type ResultWords = typeof es
