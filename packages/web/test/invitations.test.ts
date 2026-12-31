import { expect, test } from 'vitest'
import { readInviteeView, writeInviteeView } from '../src/invite/view.ts'
import { messages } from '../src/messages.ts'

const { invite, remind } = messages.invitations

test.each([
  ['', {}],
  ['?state=unanswered', { state: 'unanswered' }],
  ['?state=opted_out&search=ana&page=2', { state: 'opted_out', search: 'ana', page: 2 }],
])('what is seen of who has been invited is in the address: %s', (address, view) => {
  expect(readInviteeView(new URLSearchParams(address))).toEqual(view)
  expect(writeInviteeView(readInviteeView(new URLSearchParams(address)))).toBe(address)
})

test('what is not understood is as if it was not there', () => {
  expect(readInviteeView(new URLSearchParams('?state=lost&page=-1&search=%20'))).toEqual({})
  expect(readInviteeView(new URLSearchParams('?page=1000000'))).toEqual({})
})

test('of many addresses, only the first ones are said', () => {
  const emails = Array.from({ length: 1200 }, (_, index) => `p${index + 1}@example.org`)
  expect(invite.found.some(emails.slice(0, 6))).toMatch(/^p1@example.org, .* y p6@example.org$/)
  expect(invite.found.some(emails)).toBe(
    'p1@example.org, p2@example.org, p3@example.org, p4@example.org, p5@example.org y 1195 más',
  )
})

test('to whom a reminder does not arrive', () => {
  expect(remind.others(0, 0)).toBeUndefined()
  expect(remind.others(1, 0)).toBe('No les llegará a la que no se pudo enviar la invitación.')
  expect(remind.others(2, 1)).toBe(
    'No les llegará a las 2 a las que no se pudo enviar la invitación ni a la que no quiere más correos.',
  )
})
