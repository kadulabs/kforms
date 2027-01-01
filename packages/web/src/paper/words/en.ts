import type { PaperWords } from './es.ts'

export const en: PaperWords = {
  one: 'Mark only one',
  several: 'You can mark several',
  required: 'It has to be answered',
  accept: 'I accept',
  sheet: ['Sheet ', ' of ', ''],
  needs: {
    marked: (number, answers) => `you marked ${answers} in question ${number}`,
    written: (number, what) => `you wrote ${what} in question ${number}`,
    answered: (number) => `you answered question ${number}`,
    blank: (number) => `you left question ${number} blank`,
    number: {
      atLeast: (min) => `${min} or more`,
      atMost: (max) => `${max} or less`,
      between: (min, max) => `from ${min} to ${max}`,
    },
    date: {
      atLeast: (first) => `${first} or a later day`,
      atMost: (last) => `${last} or an earlier day`,
      between: (first, last) => `a day from ${first} to ${last}`,
    },
    time: {
      atLeast: (first) => `${first} or later`,
      atMost: (last) => `${last} or earlier`,
      between: (first, last) => `from ${first} to ${last}`,
    },
  },
  onlyIf: (needs) => `Answer only if ${needs}.`,
  partIf: (needs) => `Answer this part only if ${needs}.`,
  readIf: (needs) => `Read this only if ${needs}.`,
  optionsIf: (needs) => `If ${needs}:`,
  calculated: 'It is worked out from the rest: you can leave it blank.',
  calculatedOr: 'If you leave it blank, it is worked out from the rest.',
  requiredIf: (needs) => `It is required if ${needs}.`,
  goOn: {
    question: (number) => `go to question ${number}`,
    page: (title) => `go to “${title}”`,
    end: 'you have finished: there is no need to go on',
  },
  goOnIf: (needs, goOn) => `If ${needs}, ${goOn}.`,
  ifNot: (goOn) => `If not, ${goOn}.`,
  choices: {
    exactly: (total) => `Mark ${total}.`,
    atLeast: (total) => `Mark at least ${total}.`,
    atMost: (total) => `Mark no more than ${total}.`,
    between: (least, most) => `Mark between ${least} and ${most}.`,
    alone: (option) => `If you mark ${option}, do not mark any others.`,
  },
  number: {
    between: (min, max) => `A number from ${min} to ${max}.`,
    atLeast: (min) => `A number, ${min} or more.`,
    atMost: (max) => `A number, ${max} or less.`,
    decimals: (total) => `With no more than ${total} decimal ${total === 1 ? 'place' : 'places'}.`,
  },
  days: {
    between: (first, last) => `From ${first} to ${last}.`,
    since: (first) => `${first} or later.`,
    until: (last) => `${last} or earlier.`,
  },
  times: {
    between: (first, last) => `From ${first} to ${last}.`,
    since: (first) => `${first} or later.`,
    until: (last) => `${last} or earlier.`,
  },
  another: {
    today: (days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'day' : 'days'} ${days > 0 ? 'after' : 'before'} `
      return `${days === 0 ? '' : later}the day you fill in this sheet`
    },
    day: (number, days) => {
      const total = Math.abs(days)
      const later = `${total} ${total === 1 ? 'day' : 'days'} ${days > 0 ? 'after' : 'before'} `
      return `${days === 0 ? '' : later}the day in question ${number}`
    },
    hour: (number, minutes) => {
      const total = Math.abs(minutes)
      const later = `${total} ${total === 1 ? 'minute' : 'minutes'} ${minutes > 0 ? 'after' : 'before'} `
      return `${minutes === 0 ? '' : later}the time in question ${number}`
    },
    amount: (number) => `what you write in question ${number}`,
    since: (when) => `At the earliest, ${when}.`,
    until: (when) => `At the latest, ${when}.`,
    atLeast: (amount) => `At least ${amount}.`,
    atMost: (amount) => `At most ${amount}.`,
  },
  date: [
    ['day', 'day'],
    ['month', 'month'],
    ['year', 'year'],
  ],
  order: (total) =>
    total > 2
      ? `Write 1 beside the first one, 2 beside the second one, and so on up to ${total}.`
      : 'Write 1 beside the first one and 2 beside the second one.',
  attach: (number, most) =>
    most === 1
      ? `Attach it to these sheets and write “Question ${number}” on it.`
      : `Attach them to these sheets, no more than ${most}, and write “Question ${number}” on each one.`,
  rows: {
    atLeast: (least) => `Fill in at least ${least} rows.`,
    atMost: (most) => (most === 1 ? 'Fill in only one row.' : `Fill in ${most} rows at most.`),
    between: (least, most) =>
      least === most ? `Fill in ${most} rows.` : `Fill in between ${least} and ${most} rows.`,
    oneOf: (column, options) => `Under “${column}”, write ${options}.`,
    calculated: (columns: string) =>
      `This is worked out from the rest, and you can leave it blank: ${columns}.`,
    more: 'If you need more rows, go on in another sheet.',
  },
  sentence: 'Statement',
  documents: 'These can be downloaded from the page of the form:',
  video: 'Video:',
  seenAt: (address) => `You can watch it at ${address}`,
  said: 'This is what is said in it:',
}
