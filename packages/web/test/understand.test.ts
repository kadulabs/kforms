import { describe, expect, test } from 'vitest'
import type { Guess } from '../src/document/guess.ts'
import { type Line, type Piece, plainText } from '../src/document/line.ts'
import { understand } from '../src/document/understand.ts'

/** A line for each paragraph: `#` before a title, and between `**` what is bold. */
const pieces = (text: string): Piece[] =>
  text
    .replace(/^\n|\n\s*$/g, '')
    .split('\n')
    .map((line): Line => {
      const heading = /^(#+) /.exec(line)?.[1]
      const plain = plainText(line.replace(/^#+ /, '').replaceAll(/^\*\*|\*\*$/g, ''))
      return {
        text: plain,
        indent: /^ */.exec(line)![0].length * 6,
        ...(heading && { heading: heading.length - 1 }),
        ...(line.startsWith('**') && { isStrong: true }),
      }
    })

/** In a line, to read it at a glance: `choice¿several? What do you eat?* <Menu · Other…>`. */
function written({ kind, label, help, options, rows, scale, most, doubt, isRequired }: Guess): string {
  const ends = [scale?.low, scale?.high].filter(Boolean).join('–')
  return [
    `${kind}${doubt ? `¿${doubt}?` : ''} ${label}${isRequired ? '*' : ''}`,
    help && `{${help}}`,
    rows && `[${rows.join(' · ')}]`,
    options && `<${options.map((option) => `${option.label}${option.asksWhich ? '…' : ''}`).join(' · ')}>`,
    scale && `${scale.min}–${scale.max}${ends && ` ${ends}`}`,
    most && `max ${most}`,
  ]
    .filter(Boolean)
    .join(' ')
}

const lines = (text: string | Piece[], name = 'encuesta_del-comedor.docx') => {
  const { title, description, parts } = understand(typeof text === 'string' ? pieces(text) : text, name)
  return [
    `= ${title}`,
    ...(description ? [`: ${description}`] : []),
    ...parts.flatMap((part) => [...(part.title ? [`# ${part.title}`] : []), ...part.guesses.map(written)]),
  ]
}
/** Only the questions, when the title says nothing. */
const guesses = (text: string | Piece[]) => lines(text).slice(1)

describe('whole documents', () => {
  test('a survey with numbers and circles', () => {
    expect(
      lines(`
# Encuesta sobre el comedor del campus norte
## Sobre ti
Esta encuesta es anónima y se tarda tres minutos.
1. ¿Qué haces en la universidad? *
○ Estudio
○ Doy clase o investigo
○ Otro: ______
2. ¿En qué campus comes? (obligatoria)
   a) Norte
   b) Sur
3. ¿Cuántos días comes aquí cada semana? (del 0 al 5)
## El comedor
Piensa en el último mes.
4. ¿Qué sueles pedir?
☐ Menú del día
☐ Plato único
5. ¿Cómo valoras la comida, del 1 al 5?
8. ¿Has probado el menú nuevo? ¿Qué día?
## Para terminar
10. ¿Se lo recomendarías a alguien?  Sí / No
Observaciones
_______________
_______________
12. Tu correo, si quieres que te contestemos: ________
`),
    ).toEqual([
      '= Encuesta sobre el comedor del campus norte',
      '# Sobre ti',
      'note Esta encuesta es anónima y se tarda tres minutos.',
      'choice ¿Qué haces en la universidad?* <Estudio · Doy clase o investigo · Otro…>',
      'choice¿several? ¿En qué campus comes?* <Norte · Sur>',
      'number ¿Cuántos días comes aquí cada semana? (del 0 al 5) 0–5',
      '# El comedor',
      'note Piensa en el último mes.',
      'choice¿several? ¿Qué sueles pedir? <Menú del día · Plato único>',
      'rating ¿Cómo valoras la comida, del 1 al 5? 1–5',
      'date¿two-questions? ¿Has probado el menú nuevo? ¿Qué día?',
      '# Para terminar',
      'yes-no ¿Se lo recomendarías a alguien?',
      'long-text¿label? Observaciones',
      'email Tu correo, si quieres que te contestemos',
    ])
  })

  test('a printed form, with rooms and squares and without questions', () => {
    expect(
      lines(`
UNIVERSIDAD DE EJEMPLO
SOLICITUD DE AYUDA AL TRANSPORTE

DATOS PERSONALES
Nombre: ____________  Apellidos: ____________________
DNI: ___________ Teléfono: _________
Correo electrónico:
Fecha de nacimiento: __/__/____

DATOS DE LA AYUDA
Tipo de transporte (marque lo que proceda):
[ ] Autobús   [ ] Metro   [ ] Otro: ________
¿Ha recibido la ayuda en cursos anteriores?   SI ☐   NO ☐
En caso afirmativo, indique en cuáles: ____________
Motivo de la solicitud:
____________________________________
____________________________________

En ______________, a ___ de __________ de 20__
`),
    ).toEqual([
      '= SOLICITUD DE AYUDA AL TRANSPORTE',
      ': UNIVERSIDAD DE EJEMPLO',
      '# DATOS PERSONALES',
      'text Nombre',
      'text Apellidos',
      'identity DNI',
      'phone Teléfono',
      'email Correo electrónico',
      'date Fecha de nacimiento',
      '# DATOS DE LA AYUDA',
      'choice¿several? Tipo de transporte (marque lo que proceda) <Autobús · Metro · Otro…>',
      'yes-no ¿Ha recibido la ayuda en cursos anteriores?',
      'text¿condition? En caso afirmativo, indique en cuáles',
      'long-text Motivo de la solicitud',
    ])
  })

  test('a questionnaire with letters, sentences and where to go after each answer', () => {
    expect(
      lines(`
**Cuestionario sobre hábitos de lectura**

Buenos días. Tus respuestas son confidenciales.
* Preguntas obligatorias

1.- Sexo:
Hombre
Mujer
Prefiero no decirlo

2.- Edad: ____ años

3.- ¿Con qué frecuencia lees libros que no son de clase?
a) Nunca
b) Una vez al mes

4.- ¿Qué tipo de libros prefieres? (Marca un máximo de 2)
a) Novela
b) Ensayo
c) Otros (especificar): __________

5.- Ordena de mayor a menor importancia lo que te hace elegir un libro:
- El autor
- El precio

6.- Valora de 1 (nada de acuerdo) a 5 (muy de acuerdo) las siguientes frases:
6.1 Leer me relaja
6.2 Leer es caro

7.- ¿Recomendarías leer a tus amigos? Puntúa de 0 a 10.
8.- ¿Tienes libro electrónico?
Sí (pasa a la pregunta 9)
No (pasa a la pregunta 10)
9.- Si has contestado que sí, ¿para qué lo usas?
10.- Comentarios y sugerencias

¡Gracias por tu colaboración!
`),
    ).toEqual([
      '= Cuestionario sobre hábitos de lectura',
      ': Buenos días. Tus respuestas son confidenciales.',
      'choice Sexo <Hombre · Mujer · Prefiero no decirlo>',
      'number Edad (años)',
      'choice ¿Con qué frecuencia lees libros que no son de clase? <Nunca · Una vez al mes>',
      'choices ¿Qué tipo de libros prefieres? (Marca un máximo de 2) <Novela · Ensayo · Otros…> max 2',
      'ranking Ordena de mayor a menor importancia lo que te hace elegir un libro <El autor · El precio>',
      'matrix¿rows? Valora de 1 (nada de acuerdo) a 5 (muy de acuerdo) las siguientes frases [Leer me relaja · Leer es caro] <1 (nada de acuerdo) · 2 · 3 · 4 · 5 (muy de acuerdo)>',
      'nps ¿Recomendarías leer a tus amigos? Puntúa de 0 a 10. 0–10',
      'yes-no¿condition? ¿Tienes libro electrónico?',
      'long-text¿condition? Si has contestado que sí, ¿para qué lo usas?',
      'long-text Comentarios y sugerencias',
      'note ¡Gracias por tu colaboración!',
    ])
  })

  test('one with a number for each part, and another for each question of it', () => {
    expect(
      lines(`
**ENCUESTA DE CLIMA LABORAL**
1. DATOS DE CLASIFICACIÓN
1.1. Edad
a) Menos de 30   b) De 30 a 45   c) Más de 45
1.2. Centro de trabajo
2. CONDICIONES DE TRABAJO
2.1. ¿Dispones de los medios necesarios?   SÍ / NO
2.2. ¿Qué te falta?
.............................................
.............................................
`),
    ).toEqual([
      '= ENCUESTA DE CLIMA LABORAL',
      '# DATOS DE CLASIFICACIÓN',
      'choice Edad <Menos de 30 · De 30 a 45 · Más de 45>',
      'text Centro de trabajo',
      '# CONDICIONES DE TRABAJO',
      'yes-no ¿Dispones de los medios necesarios?',
      'long-text ¿Qué te falta?',
    ])
  })

  test('without a title, it has the name of the file', () => {
    expect(
      lines(`
## Bloque 1. Datos generales
Curso
○ 1.º
○ 2.º
## Bloque 2. Las clases
¿Te parece útil la asignatura?
Nada  1  2  3  4  5  Mucho
¿Cuál es tu grado de satisfacción general?
1 (muy bajo)
2
3 (muy alto)
¿Qué mejorarías?
Máximo 100 palabras.
Adjunta tu currículum
`),
    ).toEqual([
      '= Encuesta del comedor',
      '# Bloque 1. Datos generales',
      'choice¿label? Curso <1.º · 2.º>',
      '# Bloque 2. Las clases',
      'rating ¿Te parece útil la asignatura? 1–5 Nada–Mucho',
      'rating ¿Cuál es tu grado de satisfacción general? 1–3 Muy bajo–Muy alto',
      'long-text ¿Qué mejorarías? {Máximo 100 palabras.}',
      'file¿label? Adjunta tu currículum',
    ])
  })

  test('a box that is alone is something to accept', () => {
    expect(
      guesses(`
1. Nombre: ______
Protección de datos
Guardaremos tus datos hasta que acabe el curso.
☐ He leído y acepto las condiciones
2. Correo: ______
☐ Quiero recibir las próximas convocatorias
3. Fotos
☐ Autorizo a que se publiquen
`),
    ).toMatchInlineSnapshot(`
      [
        "text Nombre",
        "note Protección de datos",
        "consent He leído y acepto las condiciones* {Guardaremos tus datos hasta que acabe el curso.}",
        "email Correo",
        "consent Quiero recibir las próximas convocatorias",
        "consent Autorizo a que se publiquen {Fotos}",
      ]
    `)
  })

  test.each([
    ['DNI/NIE:', 'identity DNI/NIE'],
    ['DNI y letra:', 'identity DNI y letra'],
    ['Nº de teléfono móvil:', 'phone Nº de teléfono móvil'],
    ['Código postal:', 'postcode Código postal'],
    ['Cuenta bancaria (IBAN):', 'iban Cuenta bancaria (IBAN)'],
    ['Página web:', 'web Página web'],
    ['Hora de llegada:', 'time Hora de llegada'],
    ['Horas de clase:', 'text Horas de clase'],
    // With something more, or of who is not a person, it is a text.
    ['DNI y nombre del tutor:', 'text DNI y nombre del tutor'],
    ['NIF de la empresa:', 'text NIF de la empresa'],
    ['Teléfono y extensión:', 'text Teléfono y extensión'],
  ])('«%s», in a printed form', (label, guess) => {
    expect(guesses(`Solicitud\n${label} ___________`)).toEqual([guess])
  })

  test('in English', () => {
    expect(
      lines(`
# Course feedback
Please answer before Friday.
Q1. What is your programme?
Q2. How satisfied are you with the course? (1-5)
Q3. Which topics were useful? Select all that apply.
☐ Algebra
☐ Other (please specify): ____
Q4. Would you recommend it to a friend? 0 = not at all, 10 = definitely
Q5. Do you want to be contacted?
Q6. Rank these from best to worst
• Lectures
• Labs
Email:
`),
    ).toEqual([
      '= Course feedback',
      ': Please answer before Friday.',
      'long-text What is your programme?',
      'rating How satisfied are you with the course? (1-5) 1–5',
      'choices Which topics were useful? Select all that apply. <Algebra · Other…>',
      'nps Would you recommend it to a friend? 0 = not at all, 10 = definitely 0–10 Not at all–Definitely',
      'yes-no¿no-answers? Do you want to be contacted?',
      'ranking Rank these from best to worst <Lectures · Labs>',
      'email Email',
    ])
  })

  test('without questions, there is nothing to ask', () => {
    const { parts } = understand(
      pieces('# Acta de la reunión\nSe aprueba el acta anterior.\n\nNo hay más asuntos.'),
      'acta.docx',
    )
    expect(parts.flatMap((part) => part.guesses).filter(({ kind }) => kind !== 'note')).toEqual([])
  })
})

const cell = (text: string): Line[] => [{ text }]
const table = (...rows: string[][]): Piece => ({ rows: rows.map((row) => row.map(cell)) })

describe('tables', () => {
  test('sentences at the left and answers above', () => {
    expect(
      guesses([
        { text: '3. ¿Hasta qué punto estás de acuerdo?' },
        table(['', 'Nada', 'Algo', 'Mucho'], ['Hay variedad', '☐', '☐', '☐'], ['Es barato', '☐', '☐', '☐']),
      ]),
    ).toEqual([
      'matrix¿table? ¿Hasta qué punto estás de acuerdo? [Hay variedad · Es barato] <Nada · Algo · Mucho>',
    ])
  })

  test('more numbers than the ones that fit are a question for each sentence', () => {
    const numbers = Array.from({ length: 11 }, (_, at) => `${at}`)
    expect(
      guesses([
        { text: '1. Valora estos servicios' },
        table(
          ['', ...numbers],
          ['Biblioteca', ...numbers.map(() => '')],
          ['Cafetería', ...numbers.map(() => '')],
        ),
      ]),
    ).toEqual([': Valora estos servicios', 'number Biblioteca 0–10', 'number Cafetería 0–10'])
  })

  test('one that only puts things in their place', () => {
    expect(guesses([table(['Nombre', ''], ['Teléfono', ''], ['Observaciones', ''])])).toEqual([
      'text Nombre',
      'phone Teléfono',
      'long-text¿label? Observaciones',
    ])
  })

  test('sentences with the numbers beside them are also one', () => {
    expect(
      guesses(`
Valora de 1 a 3 cada servicio.
Calefacción  1  2  3
Limpieza  1  2  3
`),
    ).toEqual(['matrix¿table? Valora de 1 a 3 cada servicio. [Calefacción · Limpieza] <1 · 2 · 3>'])
  })
})
