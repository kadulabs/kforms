import type { Words } from './words.ts'

const months = 'January February March April May June July August September October November December'.split(
  ' ',
)

const and = new Intl.ListFormat('en-GB')
const or = new Intl.ListFormat('en-GB', { type: 'disjunction' })

export const en: Words = {
  locale: 'en-GB',
  and: (names) => and.format(names),
  or: (names) => or.format(names),
  fromTo: (from, to) => `from ${from} to ${to}`,
  // With its name, nobody takes the month for the day.
  day: (year, month, day) => `${Number(day)} ${months[Number(month) - 1]} ${year}`,
  yes: 'Yes',
  no: 'No',
  agreed: 'Accepted',
  levelOf: (level, last) => `${level} out of ${last}`,
  states: {
    received: { name: 'Received', meaning: 'It has arrived, and it is waiting to be reviewed.' },
    reviewing: { name: 'Under review', meaning: 'It is being reviewed now.' },
    correcting: { name: 'Changes needed', meaning: 'Something has to be corrected before going on.' },
    accepted: { name: 'Accepted', meaning: 'It has been decided: it is accepted.' },
    denied: { name: 'Denied', meaning: 'It has been decided: it is not accepted.' },
    withdrawn: { name: 'Withdrawn', meaning: 'You have withdrawn it, and nobody is going to review it.' },
  },
  limits: {
    'too-short': (limit, isOne) => `Write at least ${limit} ${isOne ? 'character' : 'characters'}.`,
    'too-long': (limit, isOne) => `The most you can write is ${limit} ${isOne ? 'character' : 'characters'}.`,
    'too-many-decimals': (limit, isOne) =>
      `Use no more than ${limit} ${isOne ? 'decimal place' : 'decimal places'}.`,
    'too-small': (limit) => `The minimum is ${limit}.`,
    'too-big': (limit) => `The maximum is ${limit}.`,
    'too-early': (limit) => `The earliest date you can choose is ${limit}.`,
    'too-late': (limit) => `The latest date you can choose is ${limit}.`,
    'before-time': (limit) => `The earliest time you can choose is ${limit}.`,
    'after-time': (limit) => `The latest time you can choose is ${limit}.`,
    'too-few': (limit) => `Choose at least ${limit}.`,
    'too-many': (limit) => `Choose no more than ${limit}.`,
    'too-many-files': (limit, isOne) => `Attach no more than ${limit} ${isOne ? 'file' : 'files'}.`,
    'too-few-rows': (limit, isOne) => `Fill in at least ${limit} ${isOne ? 'row' : 'rows'}.`,
    'too-many-rows': (limit, isOne) => `No more than ${limit} ${isOne ? 'row' : 'rows'}.`,
    'too-heavy': (limit) => `The maximum is ${limit} MB.`,
  },
  noDecimals: 'Write a whole number.',
  patterns: {
    digits: () => 'Write only digits.',
    starts: (texts) => `It has to start with ${texts}.`,
    ends: (texts) => `It has to end with ${texts}.`,
    has: (texts) => `It has to contain ${texts}.`,
    lacks: (texts) => `It cannot contain ${texts}.`,
  },
  quoted: (text) => `“${text}”`,
  problems: {
    missing: 'This question still needs an answer.',
    'not-a-number': 'Write a number.',
    'not-a-date': 'That date does not exist.',
    'not-a-time': 'Enter a time, such as 09:30.',
    'not-an-email': 'Write a full email address, such as name@example.org.',
    'not-a-phone':
      'Write a full phone number, such as 600 123 456. If it is not Spanish, start with + and its country code.',
    'not-a-web': 'Write the full address of a page, such as www.example.org.',
    'not-an-identity': 'Write a DNI with its letter, such as 12345678Z, or a NIE, such as X1234567L.',
    'not-a-passport':
      'Write a DNI with its letter, such as 12345678Z, a NIE, such as X1234567L, or a passport number.',
    'wrong-letter': 'That letter does not go with that number. Check both.',
    'not-a-postcode': 'Write the five digits, such as 47001.',
    'not-an-iban': 'That IBAN is not right. Check whether a digit is missing, extra or wrong.',
    'not-an-option': 'Choose one of the options.',
    'missing-text': 'Write which one.',
    'not-together': 'You have chosen two options that cannot go together.',
    'missing-rows': 'Some rows still need an answer.',
    program: 'Programs are not accepted. If you need to send one, put it in a .zip file.',
    'empty-file': 'It is empty.',
  },
  problem: 'This answer does not fit this question.',
  wrongCells: (count) =>
    count === 1 ? 'There is one box to correct.' : `There are ${count} boxes to correct.`,
  blankCell: 'This is missing.',
  row: 'row',
  unsorted: 'Put the list in order, or say that it is fine as it is.',
  noFile: 'Attach a file.',
  notAccepted: 'To send the form, tick this box.',
  onlyKinds: (kinds) => `Only these are accepted here: ${kinds}.`,
  files: {
    pdf: { one: 'a PDF', name: 'PDF', several: 'PDFs' },
    document: { one: 'a text document', name: 'text document', several: 'text documents' },
    sheet: { one: 'a spreadsheet', name: 'spreadsheet', several: 'spreadsheets' },
    slides: { one: 'a slide presentation', name: 'slide presentation', several: 'slide presentations' },
    image: { one: 'an image', name: 'image', several: 'images' },
    audio: { one: 'an audio file', name: 'audio file', several: 'audio files' },
    video: { one: 'a video', name: 'video', several: 'videos' },
    archive: { one: 'a compressed file', name: 'compressed file', several: 'compressed files' },
  },
  anyFile: 'a file of any type',
  accepted: {
    one: (what, size) => `${what}, ${size} MB at most.`,
    any: (most, size) => `Up to ${most} files of any type, ${size} MB at most each.`,
    ofOneKind: (most, { several }, size) => `Up to ${most} ${several}, ${size} MB at most each.`,
    ofSeveral: (most, kinds, size) => `Up to ${most} files. ${kinds}, ${size} MB at most each.`,
  },
}
