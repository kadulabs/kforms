import { daysInTrash, mostRemovals, type Removal as Removed } from '@kaduforms/api'
import { useRef, useState } from 'react'
import { useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { downloadAddress, removeDoubts, removeSubmissions, statusOf, trashForm } from '../api.ts'
import { described, Property } from '../edit/fields.tsx'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { mailTo } from '../manage/owner.tsx'
import { type Notice, sayNext } from '../manage/notice-line.tsx'
import { NotRemoved, useIsHeld } from '../manage/stopped.tsx'
import { trashedNotice } from '../manage/trash.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import type { OpenedSettings } from '../routes.tsx'
import { tableDate } from '../when.ts'

const text = messages.removal
/** The ones that are seen without asking for the rest. */
const lastOnes = 3

interface Props {
  onDone: (notice: Notice) => void
}

/** What cannot be undone goes at the end, apart from what is chosen. */
export function Removal({ onDone }: Props) {
  const { state, role } = useManagedForm()
  const isHeld = useIsHeld()
  const { removals } = useLoaderData<OpenedSettings>().removed
  return (
    <section className="block block--removal" aria-labelledby="remove">
      <h3 className="block__title" id="remove">
        {text.remove}
      </h3>
      <div className="removals">
        {role === 'owner' && isHeld ? (
          <div className="removal">
            <div className="removal__what">
              <p>
                <NotRemoved />
              </p>
            </div>
          </div>
        ) : role === 'owner' ? (
          <>
            {state !== 'draft' && <Submissions onDone={onDone} />}
            <Doubts onDone={onDone} />
            <Form />
          </>
        ) : (
          <OnlyOwner />
        )}
      </div>
      {removals.length > 0 && <Before removals={removals} />}
    </section>
  )
}

/** Who can change the form does not remove it. */
function OnlyOwner() {
  const { title, owner, ownerEmail } = useManagedForm()
  const { is, can, write } = text.onlyOwner
  return (
    <div className="removal">
      <div className="removal__what">
        <p>
          {is}
          <strong>{owner}</strong>
          {can}
        </p>
      </div>
      {ownerEmail && (
        <a className="button" href={mailTo(ownerEmail, title)}>
          {write(owner)}
        </a>
      )}
    </div>
  )
}

function Submissions({ onDone }: Props) {
  const { institution, keepsSubmissions } = useInstallation()
  const { submissions: total } = useManagedForm()
  const { removals } = useLoaderData<OpenedSettings>().removed
  const { revalidate } = useRevalidator()
  const [isAsking, setIsAsking] = useState(false)
  const { submissions } = text
  const detail = () => {
    if (keepsSubmissions) return submissions.areKept(institution)
    if (total === 0)
      return removals.some(({ isDoubt }) => !isDoubt) ? submissions.noneLeft : submissions.noneYet
    return total === 1 ? submissions.onlyOne : submissions.detail
  }
  return (
    <div className="removal">
      <div className="removal__what">
        <h4 className="removal__title">{submissions.title}</h4>
        <p>{detail()}</p>
      </div>
      {total > 0 && !keepsSubmissions && (
        <button
          type="button"
          className="button button--remove"
          aria-haspopup="dialog"
          onClick={() => setIsAsking(true)}
        >
          <Icon name="remove" />
          {text.removeAll(total)}
        </button>
      )}
      {total > 0 && isAsking && (
        <AskForAll
          onClose={() => setIsAsking(false)}
          onRemoved={(removed) => {
            setIsAsking(false)
            onDone({ text: text.removedAll(removed) })
            void revalidate()
          }}
        />
      )}
    </div>
  )
}

interface AskProps {
  onRemoved: (total: number) => void
  onClose: () => void
}

/** How many there are has to be written: who does it knows what is going to be lost, and it is not done without looking. */
function AskForAll({ onRemoved, onClose }: AskProps) {
  const { slug, submissions: total } = useManagedForm()
  const { hasFiles } = useLoaderData<OpenedSettings>().removed
  const { revalidate } = useRevalidator()
  const [written, setWritten] = useState('')
  const [isWrong, setIsWrong] = useState(false)
  /** How many there were when it could not be, because there were others. */
  const [before, setBefore] = useState<number>()
  const field = useRef<HTMLInputElement>(null)
  const needsNumber = total > 1
  const remove = async () => {
    // As it is said, or without its point.
    if (needsNumber && written.replace(/[.\s]/g, '') !== `${total}`) {
      setIsWrong(true)
      field.current!.focus()
      return
    }
    try {
      await removeSubmissions(slug, total)
    } catch (error) {
      if (statusOf(error) !== 409) throw error
      setWritten('')
      setBefore(total)
      await revalidate()
      field.current?.focus()
      return
    }
    onRemoved(total)
  }
  const problem = isWrong ? text.wrongNumber(total) : undefined
  return (
    <Confirm
      isFinal
      title={text.askAll(total)}
      news={before === undefined ? undefined : text.haveChanged(total - before)}
      detail={
        <>
          <strong>{total === 1 ? text.isFinalOne : text.areFinal}</strong>
          {hasFiles && text.norFiles}. {text.downloadBefore}{' '}
          <a href={downloadAddress(slug, 'xlsx', {})} download>
            {total === 1 ? text.theSubmission : text.theSubmissions}
          </a>
          {hasFiles && (
            <>
              {text.andFiles.and}
              <a href={downloadAddress(slug, 'zip', {})} download>
                {text.andFiles.files}
              </a>
            </>
          )}
          .
        </>
      }
      action={text.removeAll(total)}
      onConfirm={remove}
      onClose={onClose}
    >
      {needsNumber && (
        <Property
          id="remove-all"
          label={text.write(total)}
          problem={problem}
          className={`prop--short ${problem ? 'question--error' : ''}`}
        >
          <input
            ref={field}
            className="input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            {...described({ id: 'remove-all', problem })}
            value={written}
            onChange={({ target }) => {
              setWritten(target.value)
              setIsWrong(false)
            }}
          />
        </Property>
      )}
    </Confirm>
  )
}

/** They have the address of who asks, so they are not for ever. */
function Doubts({ onDone }: Props) {
  const { keepsSubmissions } = useInstallation()
  const { slug } = useManagedForm()
  const { doubts: total } = useLoaderData<OpenedSettings>().removed
  const { revalidate } = useRevalidator()
  const [isAsking, setIsAsking] = useState(false)
  const [hasChanged, setHasChanged] = useState(false)
  const { doubts } = text
  if (total === 0 || keepsSubmissions) return null
  const remove = async () => {
    try {
      await removeDoubts(slug, total)
    } catch (error) {
      if (statusOf(error) !== 409) throw error
      setHasChanged(true)
      await revalidate()
      return
    }
    setIsAsking(false)
    onDone({ text: doubts.removed(total) })
    void revalidate()
  }
  return (
    <div className="removal">
      <div className="removal__what">
        <h4 className="removal__title">{doubts.title}</h4>
        <p>{doubts.detail}</p>
      </div>
      <button
        type="button"
        className="button button--remove"
        aria-haspopup="dialog"
        onClick={() => {
          setHasChanged(false)
          setIsAsking(true)
        }}
      >
        <Icon name="remove" />
        {doubts.remove(total)}
      </button>
      {isAsking && (
        <Confirm
          isFinal
          title={doubts.ask(total)}
          news={hasChanged ? text.hasChanged : undefined}
          detail={doubts.isFinal}
          action={doubts.remove(total)}
          onConfirm={remove}
          onClose={() => setIsAsking(false)}
        />
      )}
    </div>
  )
}

/** With all that it has, and only for some days. */
function Form() {
  const { keepsSubmissions } = useInstallation()
  const { slug, title: written, state, submissions: total } = useManagedForm()
  const { revalidate } = useRevalidator()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const { form } = text
  const title = written.trim() || messages.myForms.untitled
  const isDraft = state === 'draft'
  const isKept = keepsSubmissions && total > 0
  const remove = async () => {
    sayNext(trashedNotice(await trashForm(slug), revalidate))
    await navigate('/manage', { replace: true })
  }
  return (
    <div className="removal">
      <div className="removal__what">
        <h4 className="removal__title">{form.title}</h4>
        <p>
          {isKept
            ? form.isKept(total, state === 'open')
            : isDraft
              ? form.draft(daysInTrash)
              : form.detail(total, daysInTrash)}
        </p>
      </div>
      {!isKept && (
        <button
          type="button"
          className="button button--remove"
          aria-haspopup="dialog"
          onClick={() => setIsAsking(true)}
        >
          <Icon name="remove" />
          {isDraft ? form.removeDraft : form.remove}
        </button>
      )}
      {isAsking && (
        <Confirm
          title={form.ask(title)}
          detail={isDraft ? form.detail(0, daysInTrash) : form.askDetail(total, daysInTrash)}
          action={text.remove}
          onConfirm={remove}
          onClose={() => setIsAsking(false)}
        />
      )}
    </div>
  )
}

/** Who has removed what, and when. What was in it is not anywhere. */
function Before({ removals }: { removals: Removed[] }) {
  const [isWhole, setIsWhole] = useState(false)
  const { log } = text
  return (
    <div className="removed">
      <h4 className="removed__title">{log.title}</h4>
      <ul
        // In its own height, that is moved with the arrows.
        {...(isWhole && { className: 'removed__all', tabIndex: 0, 'aria-label': log.all })}
      >
        {(isWhole ? removals : removals.slice(0, lastOnes)).map(
          ({ removedAt, by, number, total, isDoubt }) => (
            <li key={`${removedAt} ${number}`}>
              <span>
                {number ? (
                  <>
                    {log.removedOne(by)} <span className="removed__number">{number}</span>
                  </>
                ) : isDoubt ? (
                  log.removedDoubts(by, total)
                ) : (
                  log.removedAll(by, total)
                )}
              </span>
              <time dateTime={removedAt}>{tableDate(new Date(removedAt))}</time>
            </li>
          ),
        )}
      </ul>
      {removals.length > lastOnes && (
        <button
          type="button"
          className="link-button"
          aria-expanded={isWhole}
          onClick={() => setIsWhole(!isWhole)}
        >
          {isWhole
            ? log.seeLast
            : removals.length < mostRemovals
              ? log.seeAll(removals.length)
              : log.seeMost(mostRemovals)}
        </button>
      )}
    </div>
  )
}
