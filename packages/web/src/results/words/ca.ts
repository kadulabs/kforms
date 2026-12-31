import type { ResultWords } from './es.ts'

const locale = 'ca-ES'
/** Before the one and the eleven, that begin with a vowel: `de l'1`, `del 2`. */
const withThe = (word: 'de' | 'a', day: string) =>
  /^(1|11)\b/.test(day) ? `${word} l’${day}` : `${word}l ${day}`

export const ca: ResultWords = {
  language: 'ca',
  locale,
  count: (total) => `${total.toLocaleString(locale)} ${total === 1 ? 'resposta' : 'respostes'}`,
  percent: (amount) => `${amount}\u00a0%`,
  month: (date) =>
    // «de» is not said under a column.
    date.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }).replace(/^(de |d’|d')/, ''),
  option: 'Opció',
  answers: 'Respostes',
  percentage: 'Percentatge',
  several: 'Se’n podien marcar diverses: els percentatges poden sumar més de 100.',
  gone: '(ja no hi és)',
  level: 'Nivell',
  ofLevels: (last, answered) => (answered === 1 ? `de ${last}` : `de ${last}, de mitjana`),
  mark: 'Nota',
  score: 'Índex,',
  scoreRange: 'de −100 a 100',
  group: 'Grup',
  groups: {
    detractors: { name: 'Detractors', marks: '0 a 6' },
    passives: { name: 'Passius', marks: '7 i 8' },
    promoters: { name: 'Promotors', marks: '9 i 10' },
  },
  aboutScore:
    'L’índex és el percentatge de promotors menys el de detractors. Per sobre de 0, són més els qui el recomanen.',
  fewForScore: 'Amb tan poques respostes, encara diu poc.',
  aboutPlaces: 'El lloc mitjà en què s’ha col·locat cadascuna. A dalt, les que han quedat abans.',
  place: 'Lloc',
  ordinal: (place) => `${place}${{ 1: 'r', 2: 'n', 3: 'r', 4: 't' }[place] ?? 'è'}`,
  average: 'Mitjana',
  row: 'Fila',
  people: 'Persones',
  unitOfPeople: (count) => (count === 1 ? 'persona' : 'persones'),
  others: 'Altres que ja no hi són',
  value: 'Valor',
  onAverage: 'de mitjana',
  median: 'Mediana',
  min: 'Mínim',
  max: 'Màxim',
  range: (from, to) => `De ${from} a ${to}`,
  upTo: (to) => `Fins a ${to}`,
  orMore: (from) => `${from} o més`,
  eachBegins: 'Sota de cada columna, el nombre en què comença.',
  date: 'Data',
  from: 'Des de',
  to: 'Fins a',
  units: {
    day: { heading: 'Dia' },
    week: { heading: 'Setmana del' },
    month: { heading: 'Mes' },
    year: { heading: 'Any' },
  },
  before: (when, isDay) => `Abans ${isDay ? withThe('de', when) : `de ${when}`}`,
  since: (when, isDay) => `Des ${isDay ? withThe('de', when) : `de ${when}`}`,
  noDays: 'Amb aquestes dates no es pot ensenyar res sense dir la d’una persona.',
  eachWeek: 'Cada columna és una setmana, des de dilluns.',
  eachMonth: (year) => (year ? `Cada columna és un mes de ${year}.` : 'Cada columna és un mes.'),
  untold: {
    few: 'menys de 3',
    kept: 'no es diu',
    legend: 'No es diu',
    why: '«No es diu» perquè, restant, se sabria quantes són les altres.',
    sign: 'vol dir menys de 3 respostes, o un nombre amb què es podrien calcular.',
  },
  page: {
    title: 'Resultats',
    of: 'Resultats de',
    period: (start, end) =>
      start === end ? `, ${withThe('de', end)}` : `, ${withThe('de', start)} ${withThe('a', end)}`,
    why: 'On hi ha menys de 3 respostes no es dona el nombre, perquè ningú pugui saber qui ha respost.',
    ask: 'Preguntes?',
    writeTo: 'Escriu a',
    publishedOn: (day) => `Publicats el ${day}.`,
    whose: ['Són de', ', i no del web on ets.'],
    retired: {
      title: 'Aquests resultats ja no estan publicats',
      detail: 'Qui els va publicar els ha retirat.',
      ask: 'Si els necessites, escriu a',
    },
  },
}
