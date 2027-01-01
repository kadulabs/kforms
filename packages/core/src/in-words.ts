import { primaryOf, type WordLanguage } from './words/index.ts'

// A number as it is said, such as «mil doscientos euros con cincuenta céntimos»: in a paper that says how much, nobody can add a
// digit to it.

interface Counting {
  /** From 0 to 999, as it goes before the name of something. */
  small: (value: number) => string
  /** From 1 to 999 of them. */
  thousands: (count: number) => string
  millions: (count: string, isOne: boolean) => string
  /** Between what is over a thousand, or a hundred, and what is left of it. */
  rest: (bigger: string, left: number, said: string) => string
  less: (said: string) => string
  /** When nothing goes after it: «veintiún euros», but «veintiuno». */
  alone?: (said: string) => string
  /** `12,5`, with what is after the comma already said. */
  point: (units: string, decimals: string) => string
  /** After a whole number of millions it can be of another way. */
  euros: (said: string, isOne: boolean, areMillions: boolean) => string
  cents: (said: string, isOne: boolean) => string
  both: (euros: string, cents: string) => string
  percent: (said: string) => string
}

const plain = (bigger: string, _left: number, said: string) => `${bigger} ${said}`

const spanish: Counting = {
  small(value) {
    const first =
      'cero un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(
        ' ',
      )
    const tens = ',,,treinta,cuarenta,cincuenta,sesenta,setenta,ochenta,noventa'.split(',')
    const hundreds =
      ',ciento,doscientos,trescientos,cuatrocientos,quinientos,seiscientos,setecientos,ochocientos,novecientos'.split(
        ',',
      )
    if (value === 100) return 'cien'
    return inParts(value, { first, tens, hundreds, and: ' y ' })
  },
  thousands: (count) => (count === 1 ? 'mil' : `${spanish.small(count)} mil`),
  millions: (count, isOne) => `${count} ${isOne ? 'millón' : 'millones'}`,
  rest: plain,
  less: (said) => `menos ${said}`,
  alone: (said) => said.replace(/ún$/, 'uno').replace(/\bun$/, 'uno'),
  point: (units, decimals) => `${units} coma ${decimals}`,
  euros: (said, isOne, areMillions) => `${said} ${areMillions ? 'de ' : ''}${isOne ? 'euro' : 'euros'}`,
  cents: (said, isOne) => `${said} ${isOne ? 'céntimo' : 'céntimos'}`,
  both: (euros, cents) => `${euros} con ${cents}`,
  percent: (said) => `${said} por ciento`,
}

const catalan: Counting = {
  small(value) {
    const first =
      'zero un dos tres quatre cinc sis set vuit nou deu onze dotze tretze catorze quinze setze disset divuit dinou vint vint-i-un vint-i-dos vint-i-tres vint-i-quatre vint-i-cinc vint-i-sis vint-i-set vint-i-vuit vint-i-nou'.split(
        ' ',
      )
    const tens = ',,,trenta,quaranta,cinquanta,seixanta,setanta,vuitanta,noranta'.split(',')
    const hundreds =
      ',cent,dos-cents,tres-cents,quatre-cents,cinc-cents,sis-cents,set-cents,vuit-cents,nou-cents'.split(',')
    return inParts(value, { first, tens, hundreds, and: '-' })
  },
  thousands: (count) => (count === 1 ? 'mil' : `${catalan.small(count)} mil`),
  millions: (count, isOne) => `${count} ${isOne ? 'milió' : 'milions'}`,
  rest: plain,
  less: (said) => `menys ${said}`,
  point: (units, decimals) => `${units} coma ${decimals}`,
  euros: (said, isOne, areMillions) => `${said} ${areMillions ? 'd’' : ''}${isOne ? 'euro' : 'euros'}`,
  cents: (said, isOne) => `${said} ${isOne ? 'cèntim' : 'cèntims'}`,
  both: (euros, cents) => `${euros} amb ${cents}`,
  percent: (said) => `${said} per cent`,
}

const galician: Counting = {
  small(value) {
    const first =
      'cero,un,dous,tres,catro,cinco,seis,sete,oito,nove,dez,once,doce,trece,catorce,quince,dezaseis,dezasete,dezaoito,dezanove,vinte,vinte e un,vinte e dous,vinte e tres,vinte e catro,vinte e cinco,vinte e seis,vinte e sete,vinte e oito,vinte e nove'.split(
        ',',
      )
    const tens = ',,,trinta,corenta,cincuenta,sesenta,setenta,oitenta,noventa'.split(',')
    const hundreds =
      ',cento,douscentos,trescentos,catrocentos,cincocentos,seiscentos,setecentos,oitocentos,novecentos'.split(
        ',',
      )
    if (value === 100) return 'cen'
    return inParts(value, { first, tens, hundreds, and: ' e ' })
  },
  thousands: (count) => (count === 1 ? 'mil' : `${galician.small(count)} mil`),
  millions: (count, isOne) => `${count} ${isOne ? 'millón' : 'millóns'}`,
  rest: plain,
  less: (said) => `menos ${said}`,
  point: (units, decimals) => `${units} coma ${decimals}`,
  euros: (said, isOne, areMillions) => `${said} ${areMillions ? 'de ' : ''}${isOne ? 'euro' : 'euros'}`,
  cents: (said, isOne) => `${said} ${isOne ? 'céntimo' : 'céntimos'}`,
  both: (euros, cents) => `${euros} con ${cents}`,
  percent: (said) => `${said} por cento`,
}

const english: Counting = {
  small(value) {
    const first =
      'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six twenty-seven twenty-eight twenty-nine'.split(
        ' ',
      )
    const tens = ',,,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',')
    const hundreds = first.slice(0, 10).map((digit) => `${digit} hundred`)
    return inParts(value, { first, tens, hundreds, and: '-', afterHundreds: ' and ' })
  },
  thousands: (count) => `${english.small(count)} thousand`,
  millions: (count) => `${count} million`,
  rest: (bigger, left, said) => `${bigger}${left < 100 ? ' and ' : ' '}${said}`,
  less: (said) => `minus ${said}`,
  point: (units, decimals) => `${units} point ${decimals}`,
  euros: (said, isOne) => `${said} ${isOne ? 'euro' : 'euros'}`,
  cents: (said, isOne) => `${said} ${isOne ? 'cent' : 'cents'}`,
  both: (euros, cents) => `${euros} and ${cents}`,
  percent: (said) => `${said} per cent`,
}

interface Parts {
  /** From 0 to 29. */
  first: string[]
  tens: string[]
  hundreds: string[]
  /** Between the tens and the units. */
  and: string
  afterHundreds?: string
}
function inParts(value: number, { first, tens, hundreds, and, afterHundreds = ' ' }: Parts): string {
  const [hundred, left] = [Math.floor(value / 100), value % 100]
  const small =
    left < 30
      ? first[left]!
      : [tens[Math.floor(left / 10)], ...(left % 10 > 0 ? [first[left % 10]] : [])].join(and)
  if (hundred === 0) return small
  return left === 0 ? hundreds[hundred]! : `${hundreds[hundred]}${afterHundreds}${small}`
}

/** In Basque it is still to be written by somebody who knows it: a mistake here would be in how much somebody receives. */
const counting: Partial<Record<WordLanguage, Counting>> = {
  es: spanish,
  ca: catalan,
  gl: galician,
  en: english,
}

/** From here on, nobody reads it in words. */
const most = 1e12

function whole(value: number, language: Counting): string {
  const { small, thousands, millions, rest } = language
  const [million, left] = [Math.floor(value / 1e6), value % 1e6]
  const [thousand, units] = [Math.floor(left / 1000), left % 1000]
  const parts: [string, number][] = [
    ...(million > 0
      ? [[millions(whole(million, language), million === 1), million] as [string, number]]
      : []),
    ...(thousand > 0 ? [[thousands(thousand), thousand * 1000 + units] as [string, number]] : []),
    ...(units > 0 || value === 0 ? [[small(units), units] as [string, number]] : []),
  ]
  const [[first] = [''], ...others] = parts
  return others.reduce((said, [part, leftNow]) => rest(said, leftNow, part), first)
}

/** Whether a number of something can be said: with any other thing, it would have to be known whether it is «doscientos» or «doscientas». */
export const canBeInWords = (unit: string | undefined): boolean => !unit || unit === '€' || unit === '%'

/** Nothing in a language in which it is not known how, or if it is too big. */
export function inWords(value: number, unit: string | undefined, language?: string): string | undefined {
  const how = counting[primaryOf(language ?? 'es') as WordLanguage]
  const size = Math.abs(value)
  if (!how || !canBeInWords(unit) || size >= most) return undefined
  const said = unit === '€' ? money(size, how) : amount(size, how)
  const all = unit === '%' ? how.percent(said) : said
  return value < 0 ? how.less(all) : all
}

function money(size: number, how: Counting): string {
  const cents = Math.round(size * 100)
  const [euros, left] = [Math.floor(cents / 100), cents % 100]
  const saidCents = how.cents(how.small(left), left === 1)
  if (euros === 0 && left > 0) return saidCents
  const saidEuros = how.euros(whole(euros, how), euros === 1, euros >= 1e6 && euros % 1e6 === 0)
  return left > 0 ? how.both(saidEuros, saidCents) : saidEuros
}

function amount(size: number, how: Counting): string {
  const [units = '0', decimals] = size
    .toFixed(6)
    .replace(/\.?0+$/, '')
    .split('.')
  const { alone = (said) => said } = how
  const said = alone(whole(Number(units), how))
  if (!decimals) return said
  const zeros = /^0*/.exec(decimals)![0].length
  const after = [...Array.from({ length: zeros }, () => how.small(0)), alone(whole(Number(decimals), how))]
  return how.point(said, after.join(' '))
}
