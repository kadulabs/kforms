import type { Block } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { asItWas, isAsItWas, classesOf, readChoice } from '../src/reading/choice.ts'
import { spoken, voiceFor } from '../src/reading/speech.ts'
import { es } from '../src/words/es.ts'

describe('what somebody has chosen to read better', () => {
  test('is as it was if there is nothing, or if it is not ours', () => {
    for (const kept of [null, '', 'no', '[]', '3', '{"size":"huge","isSpaced":"yes","ground":7}'])
      expect(readChoice(kept)).toEqual(asItWas)
  })

  test('is what was kept', () => {
    const choice = { size: 'larger', isSpaced: true, ground: 'dark', hasLine: true, hasVoice: true } as const
    expect(readChoice(JSON.stringify(choice))).toEqual(choice)
  })

  test('keeps what is still offered of an older one', () => {
    expect(readChoice('{"ground":"cream","size":"tiny"}')).toEqual({ ...asItWas, ground: 'cream' })
  })

  test('leaves no mark in the page when it is as it was', () => {
    expect(isAsItWas(asItWas)).toBe(true)
    expect(classesOf(asItWas)).toEqual([])
    expect(isAsItWas({ ...asItWas, hasLine: true })).toBe(false)
    expect(classesOf({ ...asItWas, size: 'large', isSpaced: true, ground: 'cream' })).toEqual([
      'text--large',
      'text--spaced',
      'ground--cream',
    ])
  })
})

describe('what is said of a block', () => {
  const block: Block = {
    id: 'block',
    title: 'Tus datos',
    questions: [
      { id: 'name', type: 'text', label: '¿Cómo te llamas?', required: true, help: 'Con apellidos' },
      { id: 'comes', type: 'yes-no', label: 'Vienes', required: false },
      {
        id: 'days',
        type: 'choices',
        label: 'Días',
        required: false,
        options: [
          { id: 'one', label: 'Lunes', description: 'Por la tarde' },
          { id: 'two', label: 'Martes' },
        ],
      },
    ],
  }

  test('is all that is read, in order, and nothing for what is blank', () => {
    expect(spoken(block, es)).toEqual([
      { block: 'block', text: 'Tus datos.' },
      { block: 'block', question: 'name', text: '¿Cómo te llamas? Obligatoria. Con apellidos.' },
      { block: 'block', question: 'comes', text: 'Vienes. Opciones: Sí. No.' },
      {
        block: 'block',
        question: 'days',
        text: 'Días. Se pueden elegir varias: Lunes. Por la tarde. Martes.',
      },
    ])
    // What is closed, only if somebody has opened it.
    const [name, ...others] = block.questions
    const withMore = {
      ...block,
      moreHelp: 'Nadie más los lee',
      questions: [{ ...name!, moreHelp: '- El del carné' }, ...others],
    }
    expect(spoken(withMore, es)).toEqual(spoken(block, es))
    expect(spoken(withMore, es, [], (part) => part !== 'comes').map(({ text }) => text)).toEqual([
      'Tus datos. Nadie más los lee.',
      '¿Cómo te llamas? Obligatoria. Con apellidos. El del carné.',
      ...spoken(block, es)
        .slice(2)
        .map(({ text }) => text),
    ])
    const options = [
      { id: 'no', label: 'No' },
      { id: 'yes', label: 'Sí' },
    ]
    const rows = [{ id: 'one', label: 'Se oye bien' }]
    expect(
      spoken(
        {
          id: 'block',
          questions: [
            { id: 'room', type: 'matrix', label: 'El aula', rows, options },
            { id: 'order', type: 'ranking', label: '¿Qué va antes?', options },
            { id: 'letter', type: 'file', label: 'Carta', kinds: ['pdf'] },
            {
              id: 'who',
              type: 'table',
              label: 'Quién viene',
              columns: [
                { id: 'name', type: 'text', label: 'Nombre' },
                { id: 'mail', type: 'email', label: 'Correo' },
              ],
            },
            { id: 'when', type: 'schedule', label: 'Cuándo' },
          ],
        },
        es,
      ).map(({ text }) => text),
    ).toEqual([
      'El aula. Filas: Se oye bien. Opciones para cada fila: No. Sí.',
      '¿Qué va antes? Para poner en orden: No. Sí.',
      'Carta. Un PDF, de 10 MB como máximo.',
      'Quién viene. En cada fila: Nombre. Correo.',
      'Cuándo. Primer día. Último día. En cada fila: Día, Empieza, Termina.',
    ])
    // What is seen in an image, if it can be seen and it says something.
    const image = { sha256: 'a'.repeat(64), width: 800, height: 600, alt: 'Un plano' }
    const video = { url: 'https://video.example.org/a', title: 'Un paseo', transcript: 'Hola.' }
    const documents = ['El modelo', 'Las bases'].map((title, index) => ({
      id: `d${index}`,
      title,
      name: 'a.pdf',
      size: 1,
      sha256: 'b'.repeat(64),
    }))
    const withImage = [{ ...options[0]!, image: { ...image, alt: 'Una mesa' } }, options[1]!]
    expect(
      spoken(
        {
          id: 'block',
          title: 'La planta',
          image,
          questions: [
            { id: 'a', type: 'choice', label: 'A', image, options: withImage },
            { id: 'b', type: 'choice', label: 'B', video, options: withImage, dropdown: true },
            { id: 'c', type: 'text', label: 'C', image: { ...image, decorative: true } },
            { id: 'd', type: 'text', label: 'D', documents },
          ],
        },
        es,
      ).map(({ text }) => text),
    ).toEqual([
      'La planta. Imagen: Un plano.',
      'A. Imagen: Un plano. Opciones: No. Una mesa. Sí.',
      'B. Vídeo: Un paseo. Opciones: No. Sí.',
      'C.',
      'D. Para descargar: El modelo. Las bases.',
    ])
    // Nobody would listen to all of a long list.
    const long = Array.from({ length: 85 }, (_, index) => ({ id: `o${index}`, label: `${index}` }))
    expect(
      spoken(
        {
          id: 'block',
          questions: [{ id: 'a', type: 'choices', label: 'A', options: long, dropdown: true }],
        },
        es,
      ).map(({ text }) => text),
    ).toEqual(['A. Para buscar en una lista de 85 opciones.'])
    // The words of another language would not be understood with that voice.
    expect(
      spoken(
        {
          id: 'block',
          title: 'La planta',
          image,
          questions: [{ id: 'a', type: 'choices', label: 'A', options, required: true }],
        },
        undefined,
      ),
    ).toEqual([
      { block: 'block', text: 'La planta. Un plano.' },
      { block: 'block', question: 'a', text: 'A. No. Sí.' },
    ])
    // What comes out of a calculation, or that it is going to come out.
    const calculation = { formula: '{a} * 2' }
    const total = { id: 't', type: 'number', label: 'Total', unit: '€', required: true } as const
    expect(
      spoken(
        {
          id: 'block',
          questions: [
            { ...total, calculation },
            { ...total, calculation: { ...calculation, result: { answer: 12.5 } } },
            { ...total, calculation: { ...calculation, canChange: true } },
          ],
        },
        es,
      ).map(({ text }) => text),
    ).toEqual([
      'Total. Se calcula con lo que respondas.',
      'Total. 12,50\u00a0€.',
      'Total. Obligatoria. Se calcula solo, y puedes cambiarlo.',
    ])
    expect(spoken({ id: 'block', questions: [] }, es, ['Encuesta', undefined, ' '])).toEqual([
      { block: 'block', text: 'Encuesta.' },
    ])
  })
})

const voice = (lang: string, localService = true, isDefault = false) => ({
  lang,
  localService,
  default: isDefault,
})

describe('the voice', () => {
  test('is never one that sends what it says to another company', () => {
    expect(voiceFor([voice('es-ES', false), voice('es-MX', false, true)], 'es', ['es-ES'])).toBeUndefined()
  })

  test('speaks the language of the form', () => {
    expect(voiceFor([voice('en-US', true, true)], 'es', ['en-US'])).toBeUndefined()
    expect(voiceFor([voice('en-US', true, true), voice('es_ES')], 'es', ['en-US'])?.lang).toBe('es_ES')
  })

  test('is as the person speaks, if there is one', () => {
    const voices = [voice('es-ES', true, true), voice('es-MX'), voice('es-AR')]
    expect(voiceFor(voices, 'es', ['es-AR', 'es'])?.lang).toBe('es-AR')
    expect(voiceFor(voices, 'es', ['es-CL', 'es'])?.lang).toBe('es-ES')
  })
})
