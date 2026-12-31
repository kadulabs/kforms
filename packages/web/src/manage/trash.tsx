/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import { daysInTrash, type Trash as TrashList, type TrashedForm } from '@kaduforms/api'
import { useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { deleteTrashed, restoreForm, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstallation } from '../pages/parts.tsx'
import { daysUntil, shortDate, wholeShortDay } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { type Notice, NoticeLine } from './notice-line.tsx'

const text = messages.trash
/** When there are these days left, or fewer, it is seen without looking for it. */
const fewDays = 3
const failed: Notice = { text: text.failed, isProblem: true }

const titleOf = ({ title }: TrashedForm) => title.trim() || messages.myForms.untitled

/** What is said once a form is in the trash, where it was before. To undo it leaves it as it was. */
export function trashedNotice(form: TrashedForm, onUndone: () => Promise<void>): Notice {
  const title = titleOf(form)
  const until = new Date(form.until).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
  return {
    text: text.trashed(title, until),
    undo: async (say) => {
      try {
        await restoreForm(form.id, { isUndone: true })
        await onUndone()
        say({ text: text.undone(title) })
      } catch {
        say(failed)
      }
    },
  }
}

/** The forms that somebody has removed, and that can still be recovered. */
export function Trash() {
  const { institution, keepsSubmissions } = useInstallation()
  const { forms } = useLoaderData<TrashList>()
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useState<Notice>()
  const [toErase, setToErase] = useState<TrashedForm>()
  const restore = async (form: TrashedForm) => {
    try {
      const { slug } = await restoreForm(form.id)
      await revalidate()
      const link = form.isPublished
        ? { to: `/manage/${slug}/settings`, text: text.goToSettings }
        : { to: `/manage/${slug}/edit`, text: text.goToEditor }
      setNotice({ text: text.restored(titleOf(form), form.isPublished), link })
    } catch (error) {
      if (statusOf(error) !== 404) return setNotice(failed)
      setNotice({ text: text.isGone(titleOf(form)), isProblem: true })
      await revalidate()
    }
  }
  const erase = async (form: TrashedForm) => {
    try {
      await deleteTrashed(form.id)
    } catch (error) {
      // It has been done in another window, or its days have ended.
      if (statusOf(error) !== 404) throw error
    }
    setToErase(undefined)
    setNotice({ text: text.erased(titleOf(form)) })
    void revalidate()
  }
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <Link className="back" to="/manage">
        <Icon name="back" />
        {text.back}
      </Link>
      <h1 className="toolbar__title" id="trash">
        {text.title}
        {forms.length > 0 && <span className="toolbar__count"> {forms.length}</span>}
      </h1>
      <p className="page__text">
        {forms.length === 0
          ? text.emptyDetail(daysInTrash)
          : keepsSubmissions
            ? text.detailIfKept(daysInTrash)
            : text.detail(daysInTrash)}
      </p>
      <NoticeLine notice={notice} />
      <div className="block">
        {forms.length > 0 ? (
          <table className="forms forms--trash" role="table" aria-labelledby="trash">
            <Head />
            <tbody role="rowgroup">
              {forms.map((form) => (
                <Row
                  key={form.id}
                  form={form}
                  isKept={keepsSubmissions && form.submissions > 0}
                  onRestore={() => void restore(form)}
                  onErase={() => setToErase(form)}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyMessage icon="remove" title={text.empty}>
            <Link className="button" to="/manage">
              {text.seeForms}
            </Link>
          </EmptyMessage>
        )}
      </div>
      {toErase && (
        <Confirm
          isFinal
          title={text.askErase(titleOf(toErase))}
          detail={
            <>
              {toErase.submissions > 0 && `${text.eraseSubmissions(toErase.submissions)} `}
              <strong>{messages.removal.isFinalOne}.</strong>
            </>
          }
          action={text.erase}
          onConfirm={() => erase(toErase)}
          onClose={() => setToErase(undefined)}
        />
      )}
    </main>
  )
}

function Head() {
  const { columns } = text
  return (
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader">{columns.title}</th>
        <th role="columnheader">{columns.trashedAt}</th>
        <th role="columnheader" className="forms__count">
          {columns.submissions}
        </th>
        <th role="columnheader">{columns.until}</th>
        <th role="columnheader">
          <span className="visually-hidden">{columns.actions}</span>
        </th>
      </tr>
    </thead>
  )
}

interface RowProps {
  form: TrashedForm
  /** The university keeps what it has received, that was removed before that was decided. */
  isKept: boolean
  onRestore: () => void
  onErase: () => void
}

function Row({ form, isKept, onRestore, onErase }: RowProps) {
  const { trashedAt, submissions } = form
  const title = titleOf(form)
  const until = new Date(form.until)
  const left = daysUntil(until)
  return (
    <tr role="row">
      <th role="rowheader">{title}</th>
      <td role="cell" className="forms__last">
        <span className="forms__unit">{text.trashedAt}</span>
        <time dateTime={trashedAt}>{shortDate(new Date(trashedAt))}</time>
      </td>
      <td role="cell" className="forms__count">
        {submissions.toLocaleString('es-ES')}
        <span className="forms__unit">{messages.myForms.submissions(submissions)}</span>
      </td>
      {isKept ? (
        <td role="cell" className="forms__until">
          <span>{text.isKept}</span>
        </td>
      ) : (
        <td role="cell" className={`forms__until ${left <= fewDays ? 'forms__until--soon' : ''}`}>
          <span className="forms__unit">{text.until}</span>
          <time dateTime={form.until}>{wholeShortDay(until)}</time>, <span>{text.left(left)}</span>
        </td>
      )}
      <td role="cell" className="forms__actions">
        <button
          type="button"
          className="link-button"
          aria-label={text.restoreWhat(title)}
          onClick={onRestore}
        >
          {text.restore}
        </button>
        {!isKept && (
          <button
            type="button"
            className="link-button forms__erase"
            aria-haspopup="dialog"
            aria-label={text.eraseWhat(title)}
            onClick={onErase}
          >
            {text.erase}
          </button>
        )}
      </td>
    </tr>
  )
}
