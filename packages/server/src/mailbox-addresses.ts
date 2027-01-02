// All that arrives by email comes to the same mailbox: what goes after the plus sign says of which form it is, or to which request
// it answers.

/** What can go before the `@`, in all the servers. */
const longestLocal = 64

/** `solicitudes+ayudas@example.org`: where the requests of a form arrive. Nothing if none of its addresses fits in an email. */
export function emailAddressOf(address: string, slugs: (string | null)[]): string | undefined {
  const [local = '', domain] = address.split('@')
  const slug = slugs.find((each) => each && local.length + 1 + each.length <= longestLocal)
  return slug ? `${local}+${slug}@${domain}` : undefined
}

/** No form can have a full stop in its address. */
const toAnswer = 're.'
/** `solicitudes+re.8kq4-tm2p-xw3d@example.org`: where who has sent a request answers to what it is told. */
export const answerAddressOf = (address: string, code: string) =>
  emailAddressOf(address, [`${toAnswer}${code.toLowerCase()}`])
/** The codes among what goes after the plus signs. */
export const codesIn = (slugs: string[]): string[] =>
  slugs.flatMap((slug) => (slug.startsWith(toAnswer) ? [slug.slice(toAnswer.length).toUpperCase()] : []))

/** What goes after the plus sign in the addresses to which an email has been sent: the address of a form, or a code to answer. */
export function slugsIn(recipients: string[], address: string): string[] {
  const [name = '', domain = ''] = address.toLowerCase().split('@')
  return recipients.flatMap((recipient) => {
    const [local = '', at] = recipient.split('@')
    return at === domain && local.startsWith(`${name}+`) ? [local.slice(name.length + 1)] : []
  })
}
