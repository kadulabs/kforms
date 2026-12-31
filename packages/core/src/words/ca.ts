import type { Words } from './words.ts'

const and = new Intl.ListFormat('ca-ES')
const or = new Intl.ListFormat('ca-ES', { type: 'disjunction' })

export const ca: Words = {
  locale: 'ca-ES',
  and: (names) => and.format(names),
  or: (names) => or.format(names),
  fromTo: (from, to) => `de ${from} a ${to}`,
  day: (year, month, day) => `${day}/${month}/${year}`,
  yes: 'Sí',
  no: 'No',
  levelOf: (level, last) => `${level} de ${last}`,
  limits: {
    'too-short': (limit, isOne) => `Escriu almenys ${limit} ${isOne ? 'caràcter' : 'caràcters'}.`,
    'too-long': (limit, isOne) => `El màxim és de ${limit} ${isOne ? 'caràcter' : 'caràcters'}.`,
    'too-many-decimals': (limit, isOne) => `Escriu com a màxim ${limit} ${isOne ? 'decimal' : 'decimals'}.`,
    'too-small': (limit) => `El mínim és ${limit}.`,
    'too-big': (limit) => `El màxim és ${limit}.`,
    'too-early': (limit) => `La primera data possible és el ${limit}.`,
    'too-late': (limit) => `L’última data possible és el ${limit}.`,
    'before-time': (limit) => `L’hora mínima és ${limit}.`,
    'after-time': (limit) => `L’hora màxima és ${limit}.`,
    'too-few': (limit) => `Tria almenys ${limit}.`,
    'too-many': (limit) => `Tria com a màxim ${limit}.`,
    'too-many-files': (limit, isOne) => `Adjunta com a màxim ${limit} ${isOne ? 'fitxer' : 'fitxers'}.`,
    'too-heavy': (limit) => `El màxim són ${limit} MB.`,
  },
  noDecimals: 'Escriu un nombre sense decimals.',
  problems: {
    missing: 'Falta respondre aquesta pregunta.',
    'not-a-number': 'Escriu un nombre.',
    'not-a-date': 'Aquesta data no existeix.',
    'not-a-time': 'Escriu una hora, com ara 09:30.',
    'not-an-email': 'Escriu un correu complet, com ara nom@example.org.',
    'not-a-phone':
      'Escriu un telèfon complet, com ara 600 123 456. Si és d’un altre país, comença per + i el seu prefix.',
    'not-a-web': 'Escriu l’adreça completa d’una pàgina, com ara www.example.org.',
    'not-an-identity': 'Escriu un DNI amb la seva lletra, com ara 12345678Z, o un NIE, com ara X1234567L.',
    'not-a-passport':
      'Escriu un DNI amb la seva lletra, com ara 12345678Z, un NIE, com ara X1234567L, o el número d’un passaport.',
    'wrong-letter': 'Aquesta lletra no és la d’aquest número. Revisa les dues coses.',
    'not-a-postcode': 'Escriu les cinc xifres, com ara 47001.',
    'not-an-iban': 'Aquest IBAN no és correcte. Revisa si hi falta, hi sobra o hi ha canviada alguna xifra.',
    'not-an-option': 'Tria una de les opcions.',
    'missing-text': 'Escriu quina.',
    'not-together': 'Has marcat dues opcions que no poden anar juntes.',
    'missing-rows': 'Falta respondre alguna fila.',
    program: 'Els programes no s’admeten. Si cal, comprimeix-lo en un .zip.',
    'empty-file': 'Està buit.',
  },
  problem: 'Aquesta resposta no serveix per a aquesta pregunta.',
  unsorted: 'Ordena la llista, o digues que et va bé com està.',
  noFile: 'Adjunta un fitxer.',
  onlyKinds: (kinds) => `Aquí només s’admeten ${kinds}.`,
  files: {
    pdf: { one: 'un PDF', name: 'PDF', several: 'PDF' },
    document: { one: 'un document de text', name: 'document de text', several: 'documents de text' },
    sheet: {
      one: 'un full de càlcul',
      name: 'full de càlcul',
      several: 'fulls de càlcul',
    },
    slides: { one: 'una presentació', name: 'presentació', several: 'presentacions', isFeminine: true },
    image: { one: 'una imatge', name: 'imatge', several: 'imatges', isFeminine: true },
    audio: { one: 'un àudio', name: 'àudio', several: 'àudios' },
    video: { one: 'un vídeo', name: 'vídeo', several: 'vídeos' },
    archive: { one: 'un fitxer comprimit', name: 'fitxer comprimit', several: 'fitxers comprimits' },
  },
  anyFile: 'un fitxer de qualsevol tipus',
  accepted: {
    one: (what, size) => `${what}, de ${size} MB com a màxim.`,
    any: (most, size) => `Fins a ${most} fitxers de qualsevol tipus, de ${size} MB com a màxim cadascun.`,
    ofOneKind: (most, { several, isFeminine }, size) =>
      `Fins a ${most} ${several}, de ${size} MB com a màxim ${isFeminine ? 'cadascuna' : 'cadascun'}.`,
    ofSeveral: (most, kinds, size) => `Fins a ${most} fitxers. ${kinds}, de ${size} MB com a màxim cadascun.`,
  },
}
