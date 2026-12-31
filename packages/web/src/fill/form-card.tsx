import { type Form, formatNumber, type OfferedScore, readEmail } from '@kaduforms/core'
import { OutsideLink, useInstallation } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import { deadline } from '../when.ts'
import { writtenAddress } from './rich-text.tsx'

interface Props {
  form: Pick<Form, 'audience' | 'responsible' | 'contact' | 'purpose' | 'retention'>
  closesAt?: string | undefined
  /** Of a questionnaire. */
  score?: OfferedScore | undefined
  className?: string
}

type Name = keyof Props['form']
const said = <Each extends Name>(form: Props['form'], names: Each[]) =>
  names.flatMap((name) => {
    const fact = form[name]
    return fact?.trim() ? [{ name, fact }] : []
  })
const factsOf = (form: Props['form']) => said(form, ['audience', 'responsible', 'contact'])
/** What is done with what somebody answers. */
const ofDataIn = (form: Props['form']) => said(form, ['purpose', 'retention'])
export const hasCard = ({ form, closesAt, score }: Props): boolean =>
  Boolean(closesAt ?? score) || factsOf(form).length + ofDataIn(form).length > 0

/**
 * Until when it can be answered, who should do it, whose it is, where to ask, what is said of its score, and what is done
 * with the data.
 */
export function FormCard({ form, closesAt, score, className = 'form-intro__card' }: Props) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const { privacy } = useInstallation().links
  const ofData = ofDataIn(form)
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
      {factsOf(form).map(({ name, fact }) => (
        <div key={name}>
          <dt>{text[name]}</dt>
          <dd lang={langOf(fact)}>{name === 'contact' ? <Contact contact={fact} /> : fact}</dd>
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
      {ofData.map(({ name, fact }, index) => (
        <div key={name}>
          <dt>{text[name]}</dt>
          <dd lang={langOf(fact)}>{fact}</dd>
          {privacy && index === ofData.length - 1 && (
            <dd>
              <OutsideLink href={privacy} onPaper={writtenAddress(privacy)}>
                {text.rights}
              </OutsideLink>
            </dd>
          )}
        </div>
      ))}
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
