import type { Words } from './words.ts'

const and = new Intl.ListFormat('es-ES')
const or = new Intl.ListFormat('es-ES', { type: 'disjunction' })

export const es: Words = {
  locale: 'es-ES',
  and: (names) => and.format(names),
  or: (names) => or.format(names),
  fromTo: (from, to) => `de ${from} a ${to}`,
  day: (year, month, day) => `${day}/${month}/${year}`,
  yes: 'Sí',
  no: 'No',
  levelOf: (level, last) => `${level} de ${last}`,
  limits: {
    'too-short': (limit, isOne) => `Escribe al menos ${limit} ${isOne ? 'carácter' : 'caracteres'}.`,
    'too-long': (limit, isOne) => `El máximo es de ${limit} ${isOne ? 'carácter' : 'caracteres'}.`,
    'too-many-decimals': (limit, isOne) => `Escribe como mucho ${limit} ${isOne ? 'decimal' : 'decimales'}.`,
    'too-small': (limit) => `El mínimo es ${limit}.`,
    'too-big': (limit) => `El máximo es ${limit}.`,
    'too-early': (limit) => `La primera fecha posible es el ${limit}.`,
    'too-late': (limit) => `La última fecha posible es el ${limit}.`,
    'too-few': (limit) => `Elige al menos ${limit}.`,
    'too-many': (limit) => `Elige como mucho ${limit}.`,
    'too-many-files': (limit, isOne) => `Adjunta como mucho ${limit} ${isOne ? 'fichero' : 'ficheros'}.`,
    'too-heavy': (limit) => `El máximo son ${limit} MB.`,
  },
  noDecimals: 'Escribe un número sin decimales.',
  problems: {
    missing: 'Falta responder esta pregunta.',
    'not-a-number': 'Escribe un número.',
    'not-a-date': 'Esa fecha no existe.',
    'not-an-email': 'Escribe un correo completo, como nombre@example.org.',
    'not-a-phone':
      'Escribe un teléfono completo, como 600 123 456. Si es de otro país, empieza por + y su prefijo.',
    'not-a-web': 'Escribe la dirección completa de una página, como www.example.org.',
    'not-an-identity': 'Escribe un DNI con su letra, como 12345678Z, o un NIE, como X1234567L.',
    'not-a-passport':
      'Escribe un DNI con su letra, como 12345678Z, un NIE, como X1234567L, o el número de un pasaporte.',
    'wrong-letter': 'Esa letra no es la de ese número. Revisa las dos cosas.',
    'not-a-postcode': 'Escribe las cinco cifras, como 47001.',
    'not-an-iban': 'Ese IBAN no es correcto. Revisa si falta, sobra o está cambiada alguna cifra.',
    'not-an-option': 'Elige una de las opciones.',
    'missing-text': 'Escribe cuál.',
    'not-together': 'Has marcado dos opciones que no pueden ir juntas.',
    'missing-rows': 'Falta responder alguna fila.',
    program: 'Los programas no se admiten. Si hace falta, comprímelo en un .zip.',
    'empty-file': 'Está vacío.',
  },
  problem: 'Esta respuesta no vale para esta pregunta.',
  unsorted: 'Ordena la lista, o di que te vale como está.',
  noFile: 'Adjunta un fichero.',
  onlyKinds: (kinds) => `Aquí sólo valen ${kinds}.`,
  files: {
    pdf: { one: 'un PDF', name: 'PDF', several: 'PDF' },
    document: { one: 'un documento de texto', name: 'documento de texto', several: 'documentos de texto' },
    sheet: {
      one: 'una hoja de cálculo',
      name: 'hoja de cálculo',
      several: 'hojas de cálculo',
      isFeminine: true,
    },
    slides: { one: 'una presentación', name: 'presentación', several: 'presentaciones', isFeminine: true },
    image: { one: 'una imagen', name: 'imagen', several: 'imágenes', isFeminine: true },
    audio: { one: 'un audio', name: 'audio', several: 'audios' },
    video: { one: 'un vídeo', name: 'vídeo', several: 'vídeos' },
    archive: { one: 'un fichero comprimido', name: 'fichero comprimido', several: 'ficheros comprimidos' },
  },
  anyFile: 'un fichero de cualquier tipo',
  accepted: {
    one: (what, size) => `${what}, de ${size} MB como máximo.`,
    any: (most, size) => `Hasta ${most} ficheros de cualquier tipo, de ${size} MB como máximo cada uno.`,
    ofOneKind: (most, { several, isFeminine }, size) =>
      `Hasta ${most} ${several}, de ${size} MB como máximo cada ${isFeminine ? 'una' : 'uno'}.`,
    ofSeveral: (most, kinds, size) => `Hasta ${most} ficheros. ${kinds}, de ${size} MB como máximo cada uno.`,
  },
}
