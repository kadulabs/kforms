import type { PaperWords } from './es.ts'

// The words that change with what comes before them are avoided: the numbers go before «galdera», and there is a colon in place of
// a date with an ending.
export const eu: PaperWords = {
  one: 'Markatu bakarra',
  several: 'Bat baino gehiago marka ditzakezu',
  required: 'Erantzun egin behar da',
  accept: 'Onartzen dut',
  sheet: ['', ' / ', ' orria'],
  needs: {
    marked: (number, answers) => `${number}. galderan ${answers} markatu baduzu`,
    written: (number, what) => `${number}. galderan ${what} jarri baduzu`,
    answered: (number) => `${number}. galdera erantzun baduzu`,
    blank: (number) => `${number}. galdera hutsik utzi baduzu`,
    number: {
      atLeast: (min) => `${min} edo gehiago`,
      atMost: (max) => `${max} edo gutxiago`,
      between: (min, max) => `${min} – ${max} tarteko zenbaki bat`,
    },
    date: {
      atLeast: (first) => `${first} edo geroagoko egun bat`,
      atMost: (last) => `${last} edo lehenagoko egun bat`,
      between: (first, last) => `${first} – ${last} tarteko egun bat`,
    },
    time: {
      atLeast: (first) => `${first} edo beranduago`,
      atMost: (last) => `${last} edo lehenago`,
      between: (first, last) => `${first} – ${last} tarteko ordu bat`,
    },
  },
  onlyIf: (needs) => `Erantzun bakarrik ${needs}.`,
  partIf: (needs) => `Erantzun atal honi bakarrik ${needs}.`,
  readIf: (needs) => `Irakurri hau bakarrik ${needs}.`,
  optionsIf: (needs) => `${needs}:`,
  calculated: 'Gainerakoarekin kalkulatzen da: hutsik utz dezakezu.',
  calculatedOr: 'Hutsik uzten baduzu, gainerakoarekin kalkulatzen da.',
  requiredIf: (needs) => `Nahitaezkoa da ${needs}.`,
  goOn: {
    question: (number) => `joan ${number}. galderara`,
    page: (title) => `joan «${title}» atalera`,
    end: 'amaitu duzu: ez duzu jarraitu beharrik',
  },
  goOnIf: (needs, goOn) => `${needs}, ${goOn}.`,
  ifNot: (goOn) => `Bestela, ${goOn}.`,
  choices: {
    exactly: (total) => `Markatu ${total}.`,
    atLeast: (total) => `Markatu gutxienez ${total}.`,
    atMost: (total) => `Markatu gehienez ${total}.`,
    between: (least, most) => `Markatu gutxienez ${least} eta gehienez ${most}.`,
    alone: (option) => `${option} markatzen baduzu, ez markatu besterik.`,
  },
  number: {
    between: (min, max) => `Zenbaki bat: gutxienez ${min} eta gehienez ${max}.`,
    atLeast: (min) => `Zenbaki bat: gutxienez ${min}.`,
    atMost: (max) => `Zenbaki bat: gehienez ${max}.`,
    decimals: (total) => `Gehienez ${total} dezimal.`,
  },
  days: {
    between: (first, last) => `Data hauen artean: ${first} eta ${last}.`,
    since: (first) => `Data hau edo geroagokoa: ${first}.`,
    until: (last) => `Data hau edo lehenagokoa: ${last}.`,
  },
  times: {
    between: (first, last) => `Ordu hauen artean: ${first} eta ${last}.`,
    since: (first) => `Ordu hau edo beranduagokoa: ${first}.`,
    until: (last) => `Ordu hau edo lehenagokoa: ${last}.`,
  },
  another: {
    today: (days) => {
      const total = Math.abs(days)
      const later = ` baino ${total === 1 ? 'egun bat' : `${total} egun`} ${days > 0 ? 'geroago' : 'lehenago'}`
      return `orri hau betetzen duzun eguna${days === 0 ? '' : later}`
    },
    day: (number, days) => {
      const total = Math.abs(days)
      const later = ` baino ${total === 1 ? 'egun bat' : `${total} egun`} ${days > 0 ? 'geroago' : 'lehenago'}`
      return `${number}. galderako eguna${days === 0 ? '' : later}`
    },
    hour: (number, minutes) => {
      const total = Math.abs(minutes)
      const later = ` baino ${total === 1 ? 'minutu bat' : `${total} minutu`} ${minutes > 0 ? 'geroago' : 'lehenago'}`
      return `${number}. galderako ordua${minutes === 0 ? '' : later}`
    },
    amount: (number) => `${number}. galderan jarritakoa`,
    since: (when) => `Goizenez: ${when}.`,
    until: (when) => `Beranduenez: ${when}.`,
    atLeast: (amount) => `Gutxienez: ${amount}.`,
    atMost: (amount) => `Gehienez: ${amount}.`,
  },
  date: [
    ['year', 'urtea'],
    ['month', 'hilabetea'],
    ['day', 'eguna'],
  ],
  order: (total) =>
    total > 2
      ? `Idatzi 1 lehenengoan, 2 bigarrenean, eta horrela ${total} arte.`
      : 'Idatzi 1 lehenengoan eta 2 bigarrenean.',
  attach: (number, most) =>
    most === 1
      ? `Erantsi orri hauei, eta idatzi bertan «${number}. galdera».`
      : `Erantsi orri hauei, gehienez ${most}, eta idatzi bakoitzean «${number}. galdera».`,
  rows: {
    atLeast: (least) => `Bete gutxienez ${least} errenkada.`,
    atMost: (most) => (most === 1 ? 'Bete errenkada bakarra.' : `Bete gehienez ${most} errenkada.`),
    between: (least, most) =>
      least === most ? `Bete ${most} errenkada.` : `Bete ${least} eta ${most} errenkada artean.`,
    oneOf: (column, options) => `«${column}» zutabean, idatzi ${options}.`,
    calculated: (columns: string) =>
      `Hau gainerakoarekin kalkulatzen da, eta hutsik utz dezakezu: ${columns}.`,
    more: 'Errenkadak falta bazaizkizu, jarraitu beste orri batean.',
  },
  sentence: 'Esaldia',
  documents: 'Formularioaren orrian deskarga daitezke:',
  video: 'Bideoa:',
  seenAt: (address) => `Hemen ikus dezakezu: ${address}`,
  said: 'Hau da bertan esaten dena:',
}
