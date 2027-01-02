import type { OtherRequest } from '@kaduforms/api'
import { stateName } from '@kaduforms/core'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { joinRequest } from '../api.ts'
import { PickProperty, TextProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { shortDate } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { sayNext } from './notice-line.tsx'
import { useIsHeld } from './stopped.tsx'
import { writeView } from './view.ts'

const text = messages.joining
/** The rest is looked for in the table. */
const mostSeen = 3

interface OthersProps {
  others: OtherRequest[]
  /** With which the rest is found. */
  person: string | undefined
}

/** What the same person has sent to the form. */
export function Others({ others, person }: OthersProps) {
  const { slug } = useManagedForm()
  const seen = others.slice(0, person === undefined ? undefined : mostSeen)
  const rest = others.length - seen.length
  return (
    <p className="submission-who">
      {text.others(others.length)}{' '}
      {seen.map(({ number, state }, index) => (
        <span key={number}>
          {index > 0 && ', '}
          <Link to={`/manage/${slug}/submissions/${number}`}>{number}</Link> ({stateName(state)})
        </span>
      ))}
      {rest > 0 && (
        <>
          {' '}
          <Link to={`/manage/${slug}${writeView({ search: person! })}`}>{text.rest(rest)}</Link>
        </>
      )}
    </p>
  )
}

/** As people copy it: without its hyphen, or in lowercase. */
function numberIn(written: string): string {
  const signs = written.toUpperCase().replaceAll(/[^A-Z\d]/g, '')
  return signs.length === 8 ? `${signs.slice(0, 4)}-${signs.slice(4)}` : written.trim()
}

const another = 'another'

/** Who sent this email had already asked the same: it can be put with the rest of that request. */
export function Joining({ number, others }: { number: string; others: OtherRequest[] }) {
  const { slug } = useManagedForm()
  const isHeld = useIsHeld()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const [picked, setPicked] = useState(others[0]?.number ?? another)
  const [written, setWritten] = useState('')
  const [problem, setProblem] = useState<string>()
  const [news, setNews] = useState<string>()
  const join = async () => {
    const into = picked === another ? numberIn(written) : picked
    if (!into) {
      setProblem(text.blank)
      document.getElementById('into-number')?.focus()
      return
    }
    const done = await joinRequest(slug, number, into)
    if (done === 'unknown_request') {
      if (picked !== another) return setNews(text.gone)
      setProblem(into === number ? text.isItself : text.unknown)
      document.getElementById('into-number')?.focus()
      return
    }
    if (done) return setNews(text.hasChanged)
    sayNext({ text: text.done(number) })
    // There is nothing to go back to.
    await navigate(`/manage/${slug}/submissions/${into}`, { replace: true })
  }
  if (isHeld) return null
  return (
    <>
      <p className="email__join">
        {text.question}{' '}
        <button
          type="button"
          className="link-button"
          aria-haspopup="dialog"
          onClick={() => setIsAsking(true)}
        >
          {text.start}
        </button>
      </p>
      {isAsking && (
        <Confirm
          isForm
          title={text.title(number)}
          detail={text.detail}
          action={text.action}
          news={news}
          onConfirm={join}
          onClose={() => {
            setIsAsking(false)
            setNews(undefined)
          }}
        >
          {others.length > 0 && (
            <PickProperty
              id="into"
              label={text.which}
              names={Object.fromEntries([
                ...others.map((each) => [each.number, each.number]),
                [another, text.another],
              ])}
              descriptions={Object.fromEntries(
                others.map(({ number: each, state, submittedAt }) => [
                  each,
                  `${stateName(state)} · ${shortDate(new Date(submittedAt))}`,
                ]),
              )}
              value={picked}
              onChange={setPicked}
            />
          )}
          {picked === another && (
            <TextProperty
              id="into-number"
              label={text.number}
              help={text.numberHelp}
              isRequired
              problem={problem}
              maxLength={20}
              value={written}
              onChange={(next) => {
                setWritten(next)
                setProblem(undefined)
              }}
            />
          )}
        </Confirm>
      )}
    </>
  )
}
