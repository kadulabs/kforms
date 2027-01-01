import type { PaperWords } from './es.ts'

export const en: PaperWords = {
  one: 'Mark only one',
  several: 'You can mark several',
  required: 'It has to be answered',
  accept: 'I accept',
  sheet: ['Sheet ', ' of ', ''],
  onlyIf: (number, marked) => `Answer only if you marked ${marked} in question ${number}.`,
  partIf: (number, marked) => `Answer this part only if you marked ${marked} in question ${number}.`,
  goOn: {
    question: (number) => `go to question ${number}`,
    page: (title) => `go to “${title}”`,
    end: 'you have finished: there is no need to go on',
  },
  ifMarked: (number, marked, goOn) => `If you marked ${marked} in question ${number}, ${goOn}.`,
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
  sentence: 'Statement',
  video: 'Video:',
  seenAt: (address) => `You can watch it at ${address}`,
  said: 'This is what is said in it:',
}
