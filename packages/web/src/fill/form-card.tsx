import { type Form, readEmail } from '@kforms/core'
import { messages } from '../messages.ts'

const text = messages.fill

type Card = Pick<Form, 'audience' | 'responsible' | 'contact'>

/** Who should answer the form, whose it is and where to ask. */
export function FormCard({ form: { audience, responsible, contact } }: { form: Card }) {
  const facts = Object.entries({ audience, responsible, contact }).filter(([, fact]) => fact?.trim())
  if (facts.length === 0) return null
  return (
    <dl className="form-intro__card">
      {facts.map(([name, fact]) => (
        <div key={name}>
          <dt>{text[name as 'contact']}</dt>
          <dd>{name === 'contact' ? <Contact contact={fact!} /> : fact}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Contact({ contact }: { contact: string }) {
  const email = readEmail(contact)
  return email ? <a href={`mailto:${email}`}>{email}</a> : contact
}
