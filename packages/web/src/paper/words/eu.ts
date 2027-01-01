import type { PaperWords } from './es.ts'

// The words that change with what comes before them are avoided: the numbers go before «galdera», and there is a colon in place of
// a date with an ending.
export const eu: PaperWords = {
  one: 'Markatu bakarra',
  several: 'Bat baino gehiago marka ditzakezu',
  required: 'Erantzun egin behar da',
  accept: 'Onartzen dut',
  sheet: ['', ' / ', ' orria'],
  onlyIf: (number, marked) => `Erantzun bakarrik ${number}. galderan ${marked} markatu baduzu.`,
  partIf: (number, marked) => `Erantzun atal honi bakarrik ${number}. galderan ${marked} markatu baduzu.`,
  goOn: {
    question: (number) => `joan ${number}. galderara`,
    page: (title) => `joan «${title}» atalera`,
    end: 'amaitu duzu: ez duzu jarraitu beharrik',
  },
  ifMarked: (number, marked, goOn) => `${number}. galderan ${marked} markatu baduzu, ${goOn}.`,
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
  sentence: 'Esaldia',
  video: 'Bideoa:',
  seenAt: (address) => `Hemen ikus dezakezu: ${address}`,
  said: 'Hau da bertan esaten dena:',
}
