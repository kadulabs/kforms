import { type Form, formatNumber, type OfferedScore, readEmail } from '@kaduforms/core'
import { useLang, useWords } from '../words/reading-in.tsx'
import { deadline } from '../when.ts'

interface Props {
  form: Pick<Form, 'audience' | 'responsible' | 'contact'>
  closesAt?: string | undefined
  /** Of a questionnaire. */
  score?: OfferedScore | undefined
  className?: string
}

const factsOf = ({ audience, responsible, contact }: Props['form']) =>
  Object.entries({ audience, responsible, contact }).filter(([, fact]) => fact?.trim())
export const hasCard = ({ form, closesAt, score }: Props): boolean =>
  Boolean(closesAt ?? score) || factsOf(form).length > 0

/** Until when it can be answered, who should do it, whose it is, where to ask, and what is said of its score. */
export function FormCard({ form, closesAt, score, className = 'form-intro__card' }: Props) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const facts = factsOf(form)
  if (!hasCard({ form, closesAt, score })) return null
  return (
    <dl className={className}>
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
          <dd lang={langOf(fact)}>{name === 'contact' ? <Contact contact={fact!} /> : fact}</dd>
        </div>
      ))}
      {score && (
        <div>
          <dt>{text.score.title}</dt>
          <dd>
            <AboutScore score={score} />
          </dd>
        </div>
      )}
    </dl>
  )
}

/** How many points there are, and whether it will see its own ones. */
function AboutScore({ score: { total, told, isLater, practice } }: { score: OfferedScore }) {
  const { fill: text, language } = useWords()
  const most =
    total === undefined
      ? text.score.each
      : text.score.total(text.points(formatNumber(total, language), total === 1))
  if (told === 'nothing') return most
  const { atTheEnd, later, onSending } = text.score
  return `${most} ${practice ? atTheEnd : isLater ? later : onSending}`
}

export function Deadline({ date }: { date: string }) {
  const words = useWords()
  return <time dateTime={date}>{deadline(new Date(date), words)}</time>
}

export function Contact({ contact }: { contact: string }) {
  const email = readEmail(contact)
  return email ? <a href={`mailto:${email}`}>{email}</a> : contact
}
