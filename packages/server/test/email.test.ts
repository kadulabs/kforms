import { createServer } from 'node:net'
import { expect, test } from 'vitest'
import { connectEmail, reasonOf } from '../src/email.ts'
import { headersOfLastEmailTo, lastEmailTo, smtp } from './mailbox.ts'

const from = 'formularios@example.org'
const anAddress = () => `${crypto.randomUUID()}@example.org`
const message = { subject: 'Respuesta nueva en «Encuesta»', text: 'Hola, Inés:\n\nHa llegado una respuesta.' }

/** A server that says one line for each one that it hears, and the first one when somebody arrives. */
async function pretendServer(...lines: string[]) {
  const heard: string[] = []
  const server = createServer((socket) => {
    socket.on('error', () => undefined)
    socket.write(`${lines[0]}\r\n`)
    socket.on('data', (data) => {
      heard.push(data.toString())
      socket.write(`${lines[heard.length] ?? '500 No'}\r\n`)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as { port: number }
  return { heard, address: `127.0.0.1:${port}`, close: () => server.close() }
}
const failureOf = (sending: Promise<void>) =>
  sending.then(
    () => undefined,
    (error: unknown) => reasonOf(error),
  )

test('it arrives as it was written, in the name of the university', async () => {
  const to = anAddress()
  await connectEmail({ server: smtp, from }, 'Universidad de Ejemplo, Málaga').send({ to, ...message })
  expect(await lastEmailTo(to)).toMatchObject({
    From: { Name: 'Universidad de Ejemplo, Málaga', Address: from },
    To: [{ Address: to }],
    Subject: message.subject,
  })
  expect((await lastEmailTo(to))!.Text.trim().replaceAll('\r', '')).toBe(message.text)
  expect(await headersOfLastEmailTo(to)).toMatchObject({ 'Auto-Submitted': ['auto-generated'] })
})

test('it can be of somebody of the university, that receives what is replied', async () => {
  const to = anAddress()
  await connectEmail({ server: smtp, from }, 'Universidad').send({
    to,
    ...message,
    html: '<p>Hola</p>',
    fromName: 'Inés Robledo, de Universidad',
    replyTo: { name: 'Inés Robledo', address: 'ines@example.org' },
    headers: { 'List-Unsubscribe': '<https://forms.example.org/no>' },
  })
  expect(await lastEmailTo(to)).toMatchObject({
    From: { Name: 'Inés Robledo, de Universidad', Address: from },
  })
  expect(await headersOfLastEmailTo(to)).toMatchObject({
    'Reply-To': [expect.stringContaining('<ines@example.org>')],
    'List-Unsubscribe': ['<https://forms.example.org/no>'],
    'Auto-Submitted': ['auto-generated'],
  })
})

test('the password is never sent to a server that does not encrypt', async () => {
  const server = await pretendServer('220 smtp.example.org', '250 AUTH PLAIN LOGIN')
  const options = { server: server.address, from, user: 'forms', password: 'a-secret' }
  const failure = await failureOf(connectEmail(options, 'Universidad').send({ to: anAddress(), ...message }))
  expect(failure).toMatchObject({ code: 'ETLS' })
  expect(server.heard.join('')).not.toMatch(/AUTH/)
  server.close()
})

test('of what fails, the address of the person is not said', async () => {
  const to = anAddress()
  const server = await pretendServer(
    '220 smtp.example.org',
    '250 Hi',
    '250 Yes',
    `550 <${to}> does not exist`,
  )
  const failure = await failureOf(
    connectEmail({ server: server.address, from }, 'U').send({ to, ...message }),
  )
  expect(failure).toEqual({ code: 'EENVELOPE', command: 'RCPT TO', responseCode: 550 })
  server.close()
  const nobody = await failureOf(connectEmail({ server: server.address, from }, 'U').send({ to, ...message }))
  expect(nobody).toMatchObject({ code: 'ESOCKET' })
})
