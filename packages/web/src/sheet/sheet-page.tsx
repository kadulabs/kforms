import type { FilledSheet } from '@kaduforms/api'
import { type ReactNode, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useRevalidator } from 'react-router'
import { downloadAddress, statusOf } from '../api.ts'
import { FileState, useDropped } from '../document/choose-file.tsx'
import { CheckProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import type { Reading, SheetProblem } from './read-sheet.ts'

const text = messages.sheet

interface Wrong {
  name: string
  kind: SheetProblem | 'changed' | 'failed'
  title?: string | undefined
}

/** What there is in one of the rows, before and after keeping it. */
interface Change {
  /** Which one it is, or whose it is. */
  name: string
  note?: string | undefined
  changed: FilledSheet['changes'][number]['changed']
}
/** What the server says of a sheet, to be read. */
export interface Found {
  isSaved: boolean
  /** To keep just this. */
  seen: string
  title: string
  /** What is worth knowing before keeping it. */
  notes: string[]
  /** The first ones. */
  changes: Change[]
  total: number
  wrong: number
  problems: { row: number; of: string; label?: string; problem: string }[]
  /** What the button that keeps it says. */
  save: string
  /** What is said once it is kept. */
  saved: string
  /** If its people can be told of it by email. */
  telling?: { help: string; whyNot?: string | undefined; save: string }
}
/** What somebody has seen and wants to keep, and whether its people are told. */
export interface Keeping {
  seen: string
  isTold: boolean
}

interface Texts {
  title: string
  steps: Record<'download' | 'write' | 'upload', { title: string; detail: string }>
  action: string
  nothingToFill: { title: string; detail: string }
}

/** What it needs to know of each row, besides what it is going to send. */
interface Read {
  lines: number[]
}

interface Props<Sheet extends Read> {
  texts: Texts
  /** The ones to write in, with what is said of each one. */
  columns: { id: string; heading: string; note?: string | undefined }[]
  /** After them. */
  children?: ReactNode
  read: (file: File) => Promise<Reading<Sheet>>
  /** With what somebody has seen, it is kept. */
  send: (sheet: Sheet, keeping?: Keeping) => Promise<Found>
}

interface Seen<Sheet> {
  name: string
  read: Sheet
  found: Found
  /** It was going to be kept, and something was no longer as it was. */
  hasChanged?: boolean
}

/** To write in many submissions at once: the sheet is downloaded, somebody writes in it, and it comes back. */
export function SheetPage<Sheet extends Read>({ texts, columns, children, read, send }: Props<Sheet>) {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [reading, setReading] = useState<string>()
  const [wrong, setWrong] = useState<Wrong>()
  const [seen, setSeen] = useState<Seen<Sheet>>()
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
    const understood = await read(file)
    if ('problem' in understood) return stop(understood.problem, understood.title)
    try {
      const found = await send(understood.read)
      flushSync(() => {
        setReading(undefined)
        setSeen({ name, read: understood.read, found })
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
      <title>{`${texts.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}`}>
        <Icon name="back" />
        {text.back}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title">{texts.title}</h2>
      </div>
      {columns.length === 0 ? (
        <div className="block">
          <EmptyMessage icon="sheet" {...texts.nothingToFill} />
        </div>
      ) : (
        <>
          <ol className="block block--short sheet-steps">
            <Step {...texts.steps.download}>
              <a className="button" href={downloadAddress(slug, 'xlsx', {})} download>
                <Icon name="down" />
                {texts.action}
              </a>
            </Step>
            <Step {...texts.steps.write}>
              <ul className="sheet-steps__columns">
                {columns.map(({ id, heading, note }) => (
                  <li key={id}>
                    {heading}
                    {note && <span> {note}</span>}
                  </li>
                ))}
              </ul>
              {children}
            </Step>
            <Step {...texts.steps.upload}>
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
                  {seen.found.wrong > 0 ? text.wrong.title(seen.found.wrong) : seen.found.title}
                </h3>
                <p className="sheet-name">{seen.name}</p>
              </div>
              {seen.found.wrong > 0 ? (
                <Problems {...seen} />
              ) : (
                <Changes {...seen} send={send} onSeen={(next) => setSeen({ ...seen, ...next })} />
              )}
            </section>
          )}
        </>
      )}
    </main>
  )
}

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
function Problems({ read, found: { wrong, problems } }: Pick<Seen<Read>, 'read' | 'found'>) {
  const rows = [...Map.groupBy(problems, ({ row }) => row)]
  return (
    <div className="sheet-result">
      <p>{text.wrong.detail}</p>
      <ul className="sheet-changes sheet-changes--wrong">
        {rows.map(([row, ofRow]) => (
          <li key={row}>
            <div>
              <strong>{text.wrong.line(read.lines[row]!)}</strong> <span>{ofRow[0]!.of}</span>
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
      {wrong > problems.length && <p>{text.others(wrong - problems.length)}</p>}
    </div>
  )
}

interface ChangesProps<Sheet extends Read> extends Seen<Sheet>, Pick<Props<Sheet>, 'send'> {
  onSeen: (next: Pick<Seen<Sheet>, 'found' | 'hasChanged'>) => void
}

/** What is going to change. Nothing is kept until somebody says that it is right. */
function Changes<Sheet extends Read>({ read, found, hasChanged, send, onSeen }: ChangesProps<Sheet>) {
  const { slug } = useManagedForm()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'saving' | 'failed'>()
  const { total, changes, notes, seen, telling } = found
  const [isAsked, setIsAsked] = useState(true)
  const isTold = Boolean(telling && !telling.whyNot && isAsked)
  const save = async () => {
    if (status === 'saving') return
    setStatus('saving')
    try {
      const after = await send(read, { seen, isTold })
      if (!after.isSaved) {
        setStatus(undefined)
        return onSeen({ found: after, hasChanged: true })
      }
      sayNext({ text: after.saved })
      await navigate(`/manage/${slug}`)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <div className="sheet-result">
      <div role="alert">
        {status === 'failed' ? (
          <p className="notice notice--problem">{text.failed}</p>
        ) : (
          hasChanged && <p className="notice notice--changed">{text.changed}</p>
        )}
      </div>
      {notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
      {total > 0 && (
        <>
          <ul className="sheet-changes">
            {changes.map(({ name, note, changed }, place) => (
              // oxlint-disable-next-line react/no-array-index-key -- The same person can be there several times, and they never move.
              <li key={`${place} ${name}`}>
                <div>
                  <strong>{name}</strong> {note && <span>{note}</span>}
                </div>
                <dl>
                  {changed.map(({ label, before, after }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {after ? after.join(', ') : text.blank}
                        {before && (
                          <span>
                            {' '}
                            {text.before} {before.join(', ')}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          {total > changes.length && <p>{text.others(total - changes.length)}</p>}
          {telling && (
            <CheckProperty
              label={text.tell}
              help={telling.help}
              whyNot={telling.whyNot}
              isChecked={isAsked}
              onChange={setIsAsked}
            />
          )}
          <div className="sheet-result__do">
            <button
              type="button"
              className="button button--primary"
              aria-disabled={status === 'saving' || undefined}
              onClick={() => void save()}
            >
              {isTold ? telling!.save : found.save}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
