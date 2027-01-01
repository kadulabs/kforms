import type { FilledSheet, TeamSheet } from '@kaduforms/api'
import { type ReactNode, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { downloadAddress, fillInSheet, statusOf } from '../api.ts'
import { FileState, useDropped } from '../document/choose-file.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { type ReadSheet, readSheet, type SheetProblem } from './read-sheet.ts'

const text = messages.teamSheet
/** The ones that are named. */
const mostNamed = 10

interface Wrong {
  name: string
  kind: SheetProblem | 'changed' | 'failed'
  title?: string | undefined
}
interface Seen {
  name: string
  read: ReadSheet
  found: FilledSheet
  /** It was going to be kept, and something was no longer as it was. */
  hasChanged?: boolean
}

/** To fill in what is of the unit in many submissions at once: it is downloaded, somebody writes in it, and it comes back. */
export function FillInPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { columns } = useLoaderData<TeamSheet>()
  const { revalidate } = useRevalidator()
  const [reading, setReading] = useState<string>()
  const [wrong, setWrong] = useState<Wrong>()
  const [seen, setSeen] = useState<Seen>()
  const result = useRef<HTMLHeadingElement>(null)
  const field = useRef<HTMLInputElement>(null)

  const see = async (file: File | undefined) => {
    if (!file || reading !== undefined) return
    const { name } = file
    setReading(name)
    setWrong(undefined)
    setSeen(undefined)
    const stop = (kind: Wrong['kind'], repeated?: string) => {
      flushSync(() => {
        setReading(undefined)
        setWrong({ name, kind, title: repeated })
      })
      field.current?.focus()
    }
    const understood = await readSheet(file, columns)
    if ('problem' in understood) return stop(understood.problem, understood.title)
    const { read } = understood
    try {
      const found = await fillInSheet(slug, toSend(read))
      flushSync(() => {
        setReading(undefined)
        setSeen({ name, read, found })
      })
      result.current?.focus()
    } catch (error) {
      const isOther = statusOf(error) === 409
      if (isOther) await revalidate()
      stop(isOther ? 'changed' : 'failed')
    }
  }
  const isOver = useDropped((file) => void see(file))
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}`}>
        <Icon name="back" />
        {text.back}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title">{text.title}</h2>
      </div>
      {columns.length === 0 ? (
        <div className="block">
          <EmptyMessage icon="sheet" {...text.nothingToFill} />
        </div>
      ) : (
        <>
          <ol className="block block--short sheet-steps">
            <Step {...text.steps.download}>
              <a className="button" href={downloadAddress(slug, 'xlsx', {})} download>
                <Icon name="down" />
                {text.steps.download.action}
              </a>
            </Step>
            <Step {...text.steps.write}>
              <ul className="sheet-steps__columns">
                {columns.map(({ id, heading, isTold }) => (
                  <li key={id}>
                    {heading}
                    {isTold && <span> {text.steps.write.told}</span>}
                  </li>
                ))}
              </ul>
            </Step>
            <Step {...text.steps.upload}>
              <div role="alert">{wrong && <WhatIsWrong {...wrong} />}</div>
              <p className="visually-hidden" role="status">
                {reading !== undefined && text.reading}
              </p>
              {reading === undefined ? (
                <label className={`files__add${isOver ? ' files__add--over' : ''}`}>
                  <input
                    ref={field}
                    className="visually-hidden"
                    type="file"
                    accept=".xlsx"
                    aria-labelledby="sheet-choose"
                    aria-describedby="sheet-limits"
                    aria-invalid={!!wrong || undefined}
                    onChange={({ target }) => {
                      void see(target.files?.[0])
                      // To choose the same one again is also a change.
                      target.value = ''
                    }}
                  />
                  <span className="button" id="sheet-choose">
                    <Icon name="attach" />
                    {wrong || seen ? text.chooseAnother : text.choose}
                  </span>
                  <span className="files__or">{isOver ? text.drop : text.orDrop}</span>
                </label>
              ) : (
                <FileState name={reading}>
                  {text.reading}
                  <progress className="file__bar" max={100} aria-label={text.reading} />
                </FileState>
              )}
              <p className="files__limits" id="sheet-limits">
                {text.limits}
              </p>
            </Step>
          </ol>
          {seen && (
            <section className="block block--short" aria-labelledby="sheet-result">
              <div className="block__bar">
                <h3 className="block__title" id="sheet-result" ref={result} tabIndex={-1}>
                  {seen.found.wrong > 0
                    ? text.wrong.title(seen.found.wrong)
                    : text.changes.title(seen.found.total)}
                </h3>
                <p className="sheet-name">{seen.name}</p>
              </div>
              {seen.found.wrong > 0 ? (
                <Problems {...seen} />
              ) : (
                <Changes {...seen} onSeen={(next) => setSeen({ ...seen, ...next })} />
              )}
            </section>
          )}
        </>
      )}
    </main>
  )
}

const toSend = ({ columns, rows }: ReadSheet) => ({ columns, rows })

interface StepProps {
  title: string
  detail: string
  children: ReactNode
}

const Step = ({ title, detail, children }: StepProps) => (
  <li>
    <h3>{title}</h3>
    <p className="sheet-steps__detail">{detail}</p>
    {children}
  </li>
)

function WhatIsWrong({ name, kind, title }: Wrong) {
  const { what, instead } = text.problems[kind]
  return (
    <div className="start__wrong">
      <FileState name={name} isWrong>
        <span className="visually-hidden">{text.error}</span> {title === undefined ? what : text.twice(title)}
      </FileState>
      <p className="start__instead">{instead}</p>
    </div>
  )
}

/** With one of these, nothing can be kept. */
function Problems({ read, found: { wrong, problems } }: Seen) {
  const rows = [...Map.groupBy(problems, ({ row }) => row)]
  return (
    <div className="sheet-result">
      <p>{text.wrong.detail}</p>
      <ul className="sheet-changes sheet-changes--wrong">
        {rows.map(([row, ofRow]) => (
          <li key={row}>
            <div>
              <strong>{text.wrong.line(read.lines[row]!)}</strong> <span>{ofRow[0]!.number}</span>
            </div>
            <dl>
              {ofRow.map(({ label, problem }) => (
                <div key={`${label} ${problem}`}>
                  <dt>{label ?? text.wrong.all}</dt>
                  <dd>{problem}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {wrong > problems.length && <p>{text.changes.others(wrong - problems.length)}</p>}
    </div>
  )
}

interface ChangesProps extends Seen {
  onSeen: (next: Pick<Seen, 'found' | 'hasChanged'>) => void
}

/** What is going to change. Nothing is kept until somebody says that it is right. */
function Changes({ read, found, hasChanged, onSeen }: ChangesProps) {
  const { slug } = useManagedForm()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'saving' | 'failed'>()
  const { total, changes, same, unknown, seen } = found
  const save = async () => {
    if (status === 'saving') return
    setStatus('saving')
    try {
      const after = await fillInSheet(slug, { ...toSend(read), seen })
      if (!after.isSaved) {
        setStatus(undefined)
        return onSeen({ found: after, hasChanged: true })
      }
      sayNext({ text: text.saved(after.total) })
      await navigate(`/manage/${slug}`)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <div className="sheet-result">
      <div role="alert">
        {status === 'failed' ? (
          <p className="notice notice--problem">{text.changes.failed}</p>
        ) : (
          hasChanged && <p className="notice notice--changed">{text.changes.changed}</p>
        )}
      </div>
      {total === 0 && <p>{text.changes.nothing}</p>}
      {unknown.length > 0 && (
        <p>{text.changes.unknown(unknown.slice(0, mostNamed), unknown.length - mostNamed)}</p>
      )}
      {read.withoutNumber > 0 && <p>{text.changes.withoutNumber(read.withoutNumber)}</p>}
      {total > 0 && (
        <>
          <ul className="sheet-changes">
            {changes.map(({ number, changed }) => (
              <li key={number}>
                <strong>{number}</strong>
                <dl>
                  {changed.map(({ label, before, after }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {after ? after.join(', ') : text.changes.blank}
                        {before && (
                          <span>
                            {' '}
                            {text.changes.before} {before.join(', ')}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          {total > changes.length && <p>{text.changes.others(total - changes.length)}</p>}
          {same > 0 && <p>{text.changes.same(same)}</p>}
          <div className="sheet-result__do">
            <button
              type="button"
              className="button button--primary"
              aria-disabled={status === 'saving' || undefined}
              onClick={() => void save()}
            >
              {text.changes.save(total)}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
