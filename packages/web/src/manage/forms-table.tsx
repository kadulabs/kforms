/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import { canEdit, type ManagedForm } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { inboxAddress } from '../inbox/inbox-page.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'
import { FormState } from './form-state.tsx'
import { isOwn, titleOf } from './my-forms-view.ts'

const text = messages.myForms
const { pick, of: collectionsOf, title: collections } = messages.collections

interface Props {
  name: string
  forms: ManagedForm[]
  /** To say in what collections one is. */
  onShelve: (form: ManagedForm) => void
  /** The addresses of the chosen ones, while some are being chosen. Then nothing else is done with them. */
  picked: string[] | undefined
  onPick: (form: ManagedForm) => void
}

/** The forms, one in each line, with what can be done with it. */
export function FormsTable({ name, forms, onShelve, picked, onPick }: Props) {
  const { columns } = text
  return (
    <table
      className={`forms forms--mine ${picked ? 'forms--picking' : 'forms--shelve'}`}
      role="table"
      aria-label={name}
    >
      <thead role="rowgroup">
        <tr role="row">
          {picked && (
            <th role="columnheader">
              <span className="visually-hidden">{pick.column}</span>
            </th>
          )}
          <th role="columnheader">{columns.title}</th>
          <th role="columnheader" className="forms__address">
            {columns.address}
          </th>
          <th role="columnheader">{columns.state}</th>
          <th role="columnheader" className="forms__count">
            {columns.submissions}
          </th>
          <th role="columnheader">{columns.last}</th>
          <th role="columnheader">{columns.owner}</th>
          {!picked && (
            <th role="columnheader">
              <span className="visually-hidden">{columns.actions}</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {forms.map((form) =>
          picked ? (
            <Row
              key={form.slug}
              form={form}
              before={
                <Pick form={form} isPicked={picked.includes(form.slug)} onChange={() => onPick(form)} />
              }
            />
          ) : (
            <Row
              key={form.slug}
              form={form}
              after={<Actions form={form} onShelve={() => onShelve(form)} />}
            />
          ),
        )}
      </tbody>
    </table>
  )
}

const canIcons = {
  owner: 'group',
  editor: 'pencil',
  viewer: 'show',
  partial: 'show',
  summary: 'show',
} as const

interface RowProps {
  form: ManagedForm
  /** The cells with what is done in it. */
  before?: ReactNode
  after?: ReactNode
}

function Row({ form, before, after }: RowProps) {
  const { slug, state, submissions, lastSubmissionAt, toReview = 0, doubts = 0, role, owner } = form
  return (
    <tr role="row">
      {before}
      <th role="rowheader" className={form.title.trim() ? undefined : 'untitled'}>
        {titleOf(form)}
      </th>
      <td role="cell" className="forms__address">
        /{slug}
      </td>
      <td role="cell">
        <FormState state={state} />
      </td>
      <td role="cell" className="forms__count">
        {state !== 'draft' && (
          <>
            {submissions.toLocaleString('es-ES')}
            <span className="forms__unit">{text.submissions(submissions)}</span>
            {toReview > 0 && !before && (
              <Link className="forms__waiting" to={inboxAddress(slug)}>
                {messages.inbox.toReview(toReview)}
                <span className="visually-hidden">{text.submissionsIn(titleOf(form))}</span>
              </Link>
            )}
            {doubts > 0 && !before && (
              <Link className="forms__waiting" to={`/manage/${slug}/doubts`}>
                {messages.inbox.doubts(doubts)}
                <span className="visually-hidden">{text.submissionsIn(titleOf(form))}</span>
              </Link>
            )}
          </>
        )}
      </td>
      <td role="cell" className="forms__last">
        {lastSubmissionAt && (
          <>
            <span className="forms__unit">{text.last}</span>
            <time dateTime={lastSubmissionAt}>{shortDate(new Date(lastSubmissionAt))}</time>
          </>
        )}
      </td>
      <td role="cell" className="forms__owner">
        {isOwn(form) ? (
          text.own
        ) : (
          <>
            <span>
              <span className="forms__unit">{text.of}</span>
              {owner}
            </span>
            <span className="forms__can">
              <Icon name={canIcons[role]} />
              {text.can[role]}
            </span>
          </>
        )}
      </td>
      {after}
    </tr>
  )
}

/** All of its line presses it. */
const Pick = ({
  form,
  isPicked,
  onChange,
}: {
  form: ManagedForm
  isPicked: boolean
  onChange: () => void
}) => (
  <td role="cell" className="forms__pick">
    <label>
      <input
        className="option__mark"
        type="checkbox"
        aria-label={pick.one(titleOf(form))}
        checked={isPicked}
        onChange={onChange}
      />
    </label>
  </td>
)

function Actions({ form, onShelve }: { form: ManagedForm; onShelve: () => void }) {
  const { slug, state, role } = form
  const title = titleOf(form)
  const isDraft = state === 'draft'
  return (
    <td role="cell" className="forms__actions">
      {!isDraft && (
        <>
          <Link className="forms__main" to={slug} aria-label={text.submissionsOf(title)}>
            {text.seeSubmissions}
          </Link>
          {(state === 'open' || state === 'delivered') && (
            <Link to={`/${slug}`} aria-label={text.openWhat(title)}>
              {text.open}
            </Link>
          )}
        </>
      )}
      {canEdit(role) && (
        <Link
          className={isDraft ? 'forms__main' : undefined}
          to={`${slug}/edit`}
          aria-label={text.editWhat(title)}
        >
          {text.edit}
        </Link>
      )}
      <button
        type="button"
        className="icon-button forms__shelve"
        title={collections}
        aria-haspopup="dialog"
        onClick={onShelve}
      >
        <Icon name="collection" />
        <span className="visually-hidden">{collectionsOf(title)}</span>
      </button>
    </td>
  )
}
