import { expect, test } from 'vitest'
import { readEmail, whatIsNew } from '../src/read-email.ts'
import { emailWith } from './emails.ts'

// What is understood of an email, whoever has sent it and with whatever program.

const read = (...parts: Parameters<typeof emailWith>) => readEmail(emailWith(...parts))
const whyOf = async (...parts: Parameters<typeof emailWith>) => (await read(...parts)).discarded

test('who has written it, what it says and where it was sent are known', async () => {
  const email = await read({
    from: '=?utf-8?Q?Nuria_Fern=C3=A1ndez?= <Nuria@Example.org>',
    to: 'Solicitudes+Ayudas@example.org, "Otra persona" <otra@example.org>',
    cc: 'registro@example.org',
    subject: '=?utf-8?Q?Ayuda_de_matr=C3=ADcula?=',
    received:
      'from mx by mail.example.org with ESMTP id 1 for <solicitudes+becas@example.org>; Sat, 2 Jan 2027',
  })
  expect(email).toMatchObject({
    from: { name: 'Nuria Fernández', address: 'nuria@example.org' },
    subject: 'Ayuda de matrícula',
    text: 'Hola.',
    sentAt: new Date('2027-01-02T08:00:00Z'),
    recipients: [
      'solicitudes+ayudas@example.org',
      'otra@example.org',
      'registro@example.org',
      'solicitudes+becas@example.org',
    ],
    files: [],
  })
  expect(email.discarded).toBeUndefined()
})

test('the same email has the same key, and another one has another', async () => {
  const [one, again, other, nameless] = await Promise.all([
    read({ 'message-id': '<1@example.org>' }),
    read({ 'message-id': '<1@example.org>', received: 'for <another@example.org>' }),
    read({ 'message-id': '<2@example.org>' }),
    read({ 'message-id': undefined }),
  ])
  expect(again.key).toBe(one.key)
  expect(other.key).not.toBe(one.key)
  expect(nameless.key).toBe((await read({ 'message-id': undefined })).key)
  expect(nameless.key).not.toBe((await read({ 'message-id': undefined }, 'Otra cosa.')).key)
})

test('what comes with it is kept, and not the drawings of its signature', async () => {
  const email = await readEmail(
    Buffer.from(
      [
        'From: vega@example.org',
        'Content-Type: multipart/mixed; boundary=out',
        '',
        '--out',
        'Content-Type: multipart/related; boundary=in',
        '',
        '--in',
        'Content-Type: text/html; charset=utf-8',
        '',
        '<style>p { color: red }</style><p>Hola.</p><p>Va <b>adjunto</b>.</p><img src="cid:logo"><script>bad()</script>',
        '--in',
        'Content-Type: image/png; name=logo.png',
        'Content-ID: <logo>',
        'Content-Disposition: inline; filename=logo.png',
        '',
        'png',
        '--in--',
        '--out',
        'Content-Type: application/pdf',
        "Content-Disposition: attachment; filename*=utf-8''matr%C3%ADcula%2F1.pdf",
        'Content-Transfer-Encoding: base64',
        '',
        'aG9sYQ==',
        '--out',
        'Content-Type: image/jpeg',
        '',
        'jpeg',
        '--out--',
      ].join('\r\n'),
    ),
  )
  // In the HTML there is nothing that could run: only what is read is kept.
  expect(email.text).toBe('Hola.\n\nVa adjunto.')
  expect(email.files.map(({ name, content }) => [name, content.toString()])).toEqual([
    ['matrícula-1.pdf', 'hola'],
    ['adjunto 2', 'jpeg'],
  ])
})

test('what a program writes is told from what a person writes', async () => {
  expect(await whyOf({ 'auto-submitted': 'auto-replied' })).toBe('automatic')
  expect(await whyOf({ 'auto-submitted': 'no' })).toBeUndefined()
  expect(await whyOf({ precedence: 'auto_reply' })).toBe('automatic')
  expect(await whyOf({ from: 'MAILER-DAEMON@example.org' })).toBe('undelivered')
  expect(await whyOf({ 'content-type': 'multipart/report; report-type=delivery-status; boundary=a' })).toBe(
    'undelivered',
  )
  expect(await whyOf({ 'list-unsubscribe': '<https://example.org/out>' })).toBe('list')
  expect(await whyOf({ precedence: 'bulk' })).toBe('list')
  expect(await whyOf({ from: 'no-reply@example.org' })).toBe('no-reply')
  expect(await whyOf({ from: 'no_contestar@example.org' })).toBe('no-reply')
  expect(await whyOf({ from: 'noelia@example.org' })).toBeUndefined()
  expect(await whyOf({ from: undefined })).toBe('no-reply')
  expect(await whyOf({ 'x-spam-flag': 'YES' })).toBe('junk')
})

test('a group of people can be the address of a unit, and who has written is still known', async () => {
  const sentOn = {
    to: 'ayudas@example.org',
    'list-id': '<ayudas.example.org>',
    precedence: 'list',
    'x-forwarded-to': 'solicitudes+ayudas@example.org',
  }
  expect(await read(sentOn)).toMatchObject({
    from: { address: 'vega@example.org' },
    recipients: ['ayudas@example.org', 'solicitudes+ayudas@example.org'],
  })
  expect((await read(sentOn)).discarded).toBeUndefined()
  const renamed = { ...sentOn, from: '"Vega Ruiz via Ayudas" <ayudas@example.org>' }
  expect((await read({ ...renamed, 'x-original-from': 'Vega Ruiz <vega@example.org>' })).from).toEqual({
    name: 'Vega Ruiz',
    address: 'vega@example.org',
  })
  expect((await read({ ...renamed, 'reply-to': 'vega@example.org' })).from).toEqual({
    address: 'vega@example.org',
  })
})

test('nothing that can be hidden in a text arrives', async () => {
  const { text, subject } = await read(
    { subject: 'Uno\u202e dos\u0007' },
    'Hola\u0000\u202e.\r\n\r\n\r\n\r\nAdiós.  ',
  )
  expect(subject).toBe('Uno dos')
  expect(text).toBe('Hola.\n\nAdiós.')
})

test.each([
  ['Gmail, en español', 'El sáb, 2 ene 2027 a las 9:00, Vega Ruiz (<vega@example.org>) escribió:'],
  [
    'Gmail, in two lines',
    'El sáb, 2 ene 2027 a las 9:00, Una Persona Con Un Nombre Muy Largo\n<vega@example.org> escribió:',
  ],
  ['Gmail, en catalán', 'El dia ds., 2 de gen. 2027 a les 9:00, Vega Ruiz <vega@example.org> va escriure:'],
  ['Apple Mail', 'On 2 Jan 2027, at 09:00, Vega Ruiz <vega@example.org> wrote:'],
  [
    'Outlook',
    '________________________________\nDe: Vega Ruiz <vega@example.org>\nEnviado: sábado, 2 de enero de 2027 9:00',
  ],
  [
    'Outlook, without the line',
    'De: Vega Ruiz <vega@example.org>\nEnviado el: sábado, 2 de enero de 2027 9:00\nPara: Unidad',
  ],
  ['Outlook, sent on', '-----Mensaje original-----\nDe: Vega Ruiz'],
  ['Thunderbird', '> ¿Cuándo?'],
  ['a signature', '-- \nVega Ruiz\nTel. 600 000 000'],
])('only what is new is read: %s', (_name, quote) => {
  expect(whatIsNew(`Sí, mañana.\n\nGracias.\n\n${quote}\n\n¿Puedes venir?`)).toBe('Sí, mañana.\n\nGracias.')
})

test('what looks like a quote, and is not, is kept', () => {
  const text = 'El profesor escribió:\nno hay plazas.\n\nDe: lunes a viernes.\nY el sábado no.'
  expect(whatIsNew(text)).toBe(text)
  // Somebody has sent on something, without writing anything.
  const sentOn = '-----Mensaje reenviado-----\nDe: Vega Ruiz\n\nNo funciona.'
  expect(whatIsNew(sentOn)).toBe(sentOn)
})
