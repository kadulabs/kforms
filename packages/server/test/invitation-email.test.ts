import { type Form, newForm } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { type Invitation, invitationOf } from '../src/invitation-email.ts'

const installation = {
  institution: 'Universidad de Ejemplo',
  publicUrl: 'https://forms.example.org',
  timeZone: 'Europe/Madrid',
}
const form: Form = { ...newForm('Química & «amigos»'), summary: 'Dura 5 minutos', description: 'Otra cosa' }
const invitation: Invitation = {
  form,
  isReminder: false,
  isAnonymous: false,
  subject: 'Hola',
  message: 'Uno <b>dos</b>\n\nTres',
  owner: 'Inés Robledo',
  ownerEmail: 'ines@example.org',
  opensAt: null,
  closesAt: null,
  address: 'https://forms.example.org/quimica?i=8KQ4-TM2P-XW3D',
}
const written = (changes: Partial<Invitation> = {}, color?: string) =>
  invitationOf({ ...invitation, ...changes }, { ...installation, color })

test('what people have written cannot be anything else than a text', () => {
  const { html } = written()
  expect(html).toContain('Química &amp; «amigos»')
  expect(html).toContain('Uno &lt;b&gt;dos&lt;/b&gt;<br><br>Tres')
  expect(html).not.toContain('<b>')
  // Its line of the lists, if it has one, is what it is about.
  expect(html).toContain('</strong> Dura 5 minutos')
})

/** Its line of until when it can be answered. */
const saying = (opensAt: string | null, closesAt: string | null, language = 'es') =>
  written({
    form: { ...form, language },
    opensAt: opensAt === null ? null : new Date(opensAt),
    closesAt: closesAt === null ? null : new Date(closesAt),
  }).text.split('\n\n')[5]

test('until when it can be answered, in the time of the university', () => {
  expect(saying(null, '2099-04-09T21:59:00Z')).toBe('Puedes responder hasta el 9 de abril de 2099.')
  expect(saying(null, '2099-04-09T22:00:00Z')).toBe('Puedes responder hasta el 9 de abril de 2099.')
  expect(saying(null, '2099-04-09T12:00:00Z')).toBe(
    'Puedes responder hasta el 9 de abril de 2099 a las 14:00.',
  )
  expect(saying('2099-04-01T22:00:00Z', '2099-04-09T12:00:00Z')).toBe(
    'Puedes responder desde el 2 de abril de 2099 hasta el 9 de abril de 2099 a las 14:00.',
  )
  expect(saying('2099-04-01T22:00:00Z', null)).toBe('Puedes responder desde el 2 de abril de 2099.')
  // It has already opened.
  expect(saying('2020-04-01T22:00:00Z', null)).toMatch(/^--/)
  expect(saying(null, '2099-04-09T12:00:00Z', 'en-US')).toBe('You can answer until 9 April 2099 at 14:00.')
  // Without words of its own, in Spanish.
  expect(saying(null, '2099-04-09T21:59:00Z', 'fr')).toBe('Puedes responder hasta el 9 de abril de 2099.')
})

test('it has the colours of the form, or of the university', () => {
  expect(written({}, '#7b1e3a').html).toContain('background:#7b1e3a')
  const sun = written({ form: { ...form, look: { theme: 'sun' } } }, '#7b1e3a').html
  expect(sun).toContain('background:#f5b81c')
  // Over a light one, in black; and to write, a darker one.
  expect(sun).toMatch(/color:#000000">Responder/)
  expect(sun).not.toMatch(/color:#f5b81c/)
})

test('its image only goes if it is wide: in an email it cannot be cut', () => {
  const banner = { sha256: 'a'.repeat(64), width: 1600, height: 500, alt: 'Un telescopio' }
  const withBanner = (change: object, cover?: 'title') =>
    written({ form: { ...form, look: { banner: { ...banner, ...change }, ...(cover && { cover }) } } }).html
  const image = `<img src="https://forms.example.org/api/images/${banner.sha256}" width="600" alt="Un telescopio"`
  expect(withBanner({})).toContain(image)
  expect(withBanner({ decorative: true })).toContain('alt=""')
  expect(withBanner({ height: 1000 })).not.toContain('<img')
  expect(withBanner({}, 'title')).not.toContain('<img')
})

test('without an address that has been checked, nobody is told to reply', () => {
  const sent = written({ ownerEmail: undefined, isReminder: true })
  expect(sent.replyTo).toBeUndefined()
  expect(sent.text).not.toContain('Contesta a este correo')
  expect(sent.text).toContain('Si ya respondiste con otro enlace')
})

/** As many as that, each one with its address. */
const missing = (total: number) =>
  Array.from({ length: total }, (_each, index) => ({
    label: `Grupo <${index + 1}>`,
    address: `https://forms.example.org/quimica#group=${index + 1}`,
  }))

describe('to who is in charge of something that has not arrived', () => {
  test('each thing has its button, and there is not one for all of them', () => {
    const { html, text } = written({ isReminder: true, missing: missing(2) })
    expect(html).toContain('Grupo &lt;1&gt;')
    expect(html).toContain('href="https://forms.example.org/quimica#group=2"')
    expect(html).not.toContain(`href="${invitation.address}"`)
    expect(text).toContain('Faltan por llegar:')
    expect(text).not.toContain('?i=')
  })

  test('if they are many, the rest are only counted', () => {
    const { html, text } = written({ isReminder: true, missing: missing(53) })
    expect(text).toContain('#group=50')
    expect(text).not.toContain('#group=51')
    expect(text).toContain('Y 3 más.')
    expect(html).toContain('Y 3 más.')
  })
})
