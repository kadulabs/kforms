import type { Expected } from '@kaduforms/api'
import { useDeferredValue, useState } from 'react'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { putInCharge } from '../api.ts'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { readExpectedView, writeExpectedView } from './expected-view.ts'
import { useManagedForm } from './form-layout.tsx'
import { type PastedList, readInChargeList } from './in-charge-list.ts'
import { sayNext } from './notice-line.tsx'

const { inCharge, failed } = messages.expected
const text = inCharge.list
/** The ones that are named. The rest are also kept. */
const mostNamed = 100

/** To say at once who has to send each of the ones that are awaited, from a list that somebody already has. */
export function InChargePage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { questions } = useLoaderData<Expected>()
  const navigate = useNavigate()
  const asked = readExpectedView(useSearchParams()[0]).question
  const question = questions.find(({ id }) => id === asked) ?? questions[0]!
  const [pasted, setPasted] = useState('')
  const [status, setStatus] = useState<'saving' | 'failed'>()
  const read = readInChargeList(useDeferredValue(pasted), question.options)
  const { changes } = read
  const back = `/manage/${slug}/missing${writeExpectedView({ question: question.id })}`
  const save = async () => {
    if (status === 'saving') return
    setStatus('saving')
    try {
      await putInCharge(
        slug,
        question.id,
        changes.map(({ option, emails }) => ({ option: option.id, emails })),
      )
      sayNext({ text: text.saved(changes.length) })
      await navigate(back)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <main className="page page--list">
      <title>{`${inCharge.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={back}>
        <Icon name="back" />
        {text.back}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title">{inCharge.title}</h2>
      </div>
      <div className="charge">
        <section className="block" aria-labelledby="pasted-list">
          <h3 className="block__title" id="pasted-list">
            {text.pasted}
          </h3>
          <div className="props">
            <div className="prop">
              <label className="question__label" htmlFor="people">
                {text.paste}
              </label>
              <textarea
                className="input charge__box"
                id="people"
                rows={14}
                autoComplete="off"
                spellCheck={false}
                value={pasted}
                aria-describedby="people-help"
                onChange={({ target }) => setPasted(target.value)}
              />
              <p className="prop__help" id="people-help">
                {text.pasteHelp}
              </p>
            </div>
          </div>
        </section>
        <section className="block" aria-labelledby="found-people">
          <h3 className="block__title" id="found-people">
            {text.found}
          </h3>
          <div className="charge__notes" role="status">
            {pasted.trim() !== '' && <Notes {...read} />}
          </div>
          {pasted.trim() ? (
            <div className="charge__found">
              <Wrong {...read} />
              <Changes {...read} />
              <div role="alert">
                {status === 'failed' && <p className="notice notice--problem">{failed}</p>}
              </div>
              {changes.length > 0 && (
                <div>
                  <button
                    type="button"
                    className="button button--primary"
                    aria-disabled={status === 'saving' || undefined}
                    onClick={() => void save()}
                  >
                    {text.save(changes.length)}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <EmptyMessage icon="group" title={text.nothingYet} />
          )}
        </section>
      </div>
    </main>
  )
}

const Notes = ({ changes, same, withoutEmail }: PastedList) => (
  <>
    <p>{changes.length > 0 ? text.changes(changes.length) : text.nothingNew}</p>
    {same > 0 && <p>{text.same(same)}</p>}
    {withoutEmail > 0 && <p>{text.withoutEmail(withoutEmail)}</p>}
  </>
)

/** The lines that are not understood. The others can be kept. */
function Wrong({ wrong }: PastedList) {
  if (wrong.length === 0) return null
  return (
    <div>
      <p>{text.wrong(wrong.length)}</p>
      <ul className="sheet-changes sheet-changes--wrong charge__wrong">
        {wrong.slice(0, mostNamed).map(({ line, written, why }) => (
          <li key={line}>
            <strong>{text.line(line)}</strong>
            <div>
              {written} <em>{text.why[why]}</em>
            </div>
          </li>
        ))}
      </ul>
      {wrong.length > mostNamed && <p>{text.more(wrong.length - mostNamed)}</p>}
    </div>
  )
}

function Changes({ changes }: PastedList) {
  if (changes.length === 0) return null
  return (
    <div>
      <ul className="sheet-changes">
        {changes.slice(0, mostNamed).map(({ option: { id, label, group, inCharge: before }, emails }) => (
          <li key={id}>
            <div>
              <strong>{label}</strong> {group && <span>{group}</span>}
            </div>
            <div className="charge__people">
              {emails.join(', ')}{' '}
              {before.length > 0 && (
                <span>
                  {text.before} {before.join(', ')}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {changes.length > mostNamed && <p>{text.more(changes.length - mostNamed)}</p>}
    </div>
  )
}
