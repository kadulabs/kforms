import { type Form, readEmail } from '@kforms/core'
import { messages } from '../messages.ts'
import { deadline } from '../when.ts'

const text = messages.fill

interface Props {
  form: Pick<Form, 'audience' | 'responsible' | 'contact'>
  closesAt?: string | undefined
}

const factsOf = ({ audience, responsible, contact }: Props['form']) =>
  Object.entries({ audience, responsible, contact }).filter(([, fact]) => fact?.trim())
export const hasCard = (form: Props['form'], closesAt?: string): boolean =>
  Boolean(closesAt) || factsOf(form).length > 0

/** Until when it can be answered, who should do it, whose it is and where to ask. */
export function FormCard({ form, closesAt }: Props) {
  const facts = factsOf(form)
  if (facts.length === 0 && !closesAt) return null
  return (
    <dl className="form-intro__card">
      {closesAt && (
        <div>
          <dt>{text.closes}</dt>
          <dd>
            <Deadline date={closesAt} />
          </dd>
        </div>
      )}
      {facts.map(([name, fact]) => (
        <div key={name}>
          <dt>{text[name as 'contact']}</dt>
          <dd>{name === 'contact' ? <Contact contact={fact!} /> : fact}</dd>
        </div>
      ))}
    </dl>
  )
}

export const Deadline = ({ date }: { date: string }) => (
  <time dateTime={date}>{deadline(new Date(date))}</time>
)

export function Contact({ contact }: { contact: string }) {
  const email = readEmail(contact)
  return email ? <a href={`mailto:${email}`}>{email}</a> : contact
}
