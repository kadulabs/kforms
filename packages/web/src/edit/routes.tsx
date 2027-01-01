import {
  canJump,
  deciderOf,
  type Form,
  jumpsOf,
  outcomesOf,
  type Page,
  type Question,
  theEnd,
} from '@kaduforms/core'
import { Fragment, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import {
  calculatedBy,
  type Changed,
  changedBy,
  changedByOthers,
  limitedBy,
  offeredBy,
  type Routes,
  routesOf,
  type Shown,
  targetName,
} from './branches.ts'
import { useEditor } from './context.ts'
import { SelectProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { nameOf } from './names.ts'

const text = messages.edit.branches

const isAny = ({ shown, required }: Changed) => shown.length + required.length > 0

/** To choose where to go. What cannot be is only there if it is what there was. */
function Targets({ form, page, chosen }: { form: Form; page: Page; chosen: string | undefined }) {
  const later = form.pages.slice(form.pages.indexOf(page) + 1).map(({ id }) => id)
  const isWrong = chosen !== undefined && chosen !== theEnd && !later.includes(chosen)
  return [...(isWrong ? [chosen] : []), ...later, theEnd].map((target) => (
    <option key={target} value={target}>
      {targetName(form, target)}
    </option>
  ))
}

const RouteList = ({ jumps, otherwise }: Pick<Routes, 'jumps'> & { otherwise?: string }) => (
  <dl className="routes">
    {[...jumps, ...(otherwise === undefined ? [] : [{ id: '', answer: text.otherwise, to: otherwise }])].map(
      ({ id, answer, to }) => (
        <div key={id}>
          <dt>{answer}</dt>
          <dd>
            <Icon name="right" />
            {to}
          </dd>
        </div>
      ),
    )}
  </dl>
)

/** Under the page, where it goes when it is not to the next one. */
export function PageEnd({ page }: { page: Page }) {
  const { state } = useEditor()
  const routes = routesOf(state.form, page)
  if (!routes) return null
  const { decider, jumps, otherwise } = routes
  return (
    <div className="page-end">
      <Icon name="jump" />
      {decider ? (
        <div>
          <p>
            {text.endDepends} <b>{decider.name}</b>
          </p>
          <RouteList jumps={jumps} otherwise={otherwise} />
        </div>
      ) : (
        <p>
          {text.endGoes} <b>{otherwise}</b>
        </p>
      )}
    </div>
  )
}

/** In the properties of a page. After the last one there is nowhere to go. */
export function EndProperty({ page }: { page: Page }) {
  const { state, problems, write, show } = useEditor()
  const { form } = state
  if (page === form.pages.at(-1) && page.goTo === undefined) return null
  const problem = problems.get(page.id)
  const { decider, jumps } = routesOf(form, page) ?? {}
  return (
    <div className="props__own">
      <SelectProperty
        id={ids.end}
        label={text.whenEnds}
        help={text.endHelp}
        problem={problem && problem.check === undefined && page.goTo !== undefined ? problem.what : undefined}
        value={page.goTo ?? ''}
        onChange={(goTo) => write(page.id, { goTo: goTo || undefined })}
      >
        <option value="">{text.nextPage}</option>
        <Targets form={form} page={page} chosen={page.goTo} />
      </SelectProperty>
      {decider && (
        <div className="prop">
          <p className="question__label">
            {text.except}{' '}
            <button type="button" className="link-button" onClick={() => show(decider.id)}>
              {decider.name}
            </button>
          </p>
          <RouteList jumps={jumps!} />
        </div>
      )}
    </div>
  )
}

/** To go to each one. */
function ShownList({ shown, text: start, icon = 'when' }: { shown: Shown[]; text: string; icon?: IconName }) {
  const { show } = useEditor()
  return (
    <p className="then__shows">
      <Icon name={icon} />
      <span>
        {start}{' '}
        {shown.map((part, index) => (
          <Fragment key={part.id}>
            {index > 0 && (index === shown.length - 1 ? text.and : ', ')}
            <button type="button" className="link-button" onClick={() => show(part.id)}>
              {part.name}
            </button>
          </Fragment>
        ))}
      </span>
    </p>
  )
}

/** What appears, and what has to be answered. */
const ChangedList = ({ shown, required, text: start }: Changed & { text: (total: number) => string }) => (
  <>
    {shown.length > 0 && <ShownList shown={shown} text={start(shown.length)} />}
    {required.length > 0 && <ShownList shown={required} text={text.required.with(required.length)} />}
  </>
)

/** In the properties of a question: what each answer changes. Nothing, if its answers are not a few. */
export function OutcomesProperty({ question, page }: { question: Question; page: Page }) {
  const { state, problems, write, show } = useEditor()
  const { form } = state
  const others = changedByOthers(form, question)
  const hasOthers = isAny(others)
  const limited = limitedBy(form, question.id)
  const offered = offeredBy(form, question.id)
  const calculated = calculatedBy(form, question.id)
  const used = calculated.length > 0 && (
    <ShownList shown={calculated} text={messages.edit.calculation.isSource} icon="calculation" />
  )
  const outcomes = outcomesOf(question).map(({ id, label }) => ({
    id,
    label: label.trim() || messages.edit.untitled.option,
    changed: changedBy(form, question.id, id),
  }))
  const jumps = jumpsOf(question)
  const changes =
    jumps.size > 0 ||
    hasOthers ||
    offered.length > 0 ||
    calculated.length > 0 ||
    outcomes.some(({ changed }) => isAny(changed))
  const [isOpen, setIsOpen] = useState(changes)
  if (outcomes.length === 0)
    return (
      (hasOthers || limited.length > 0 || calculated.length > 0) && (
        <div className="props__own">
          <ChangedList {...others} text={text.depends} />
          {limited.length > 0 && <ShownList shown={limited} text={messages.edit.limits.isLimitOf} />}
          {used}
        </div>
      )
    )

  const decider = deciderOf(page)
  const other = jumps.size === 0 && decider ? decider : undefined
  const isLast = page === form.pages.at(-1)
  const isJumping = jumps.size > 0 || (canJump(question) && !isLast && !other)
  const problem = problems.get(question.id)
  const go = (answer: string, target: string) => {
    const next = new Map(jumps)
    if (target === '') next.delete(answer)
    else next.set(answer, target)
    write(question.id, { goTo: next.size > 0 ? Object.fromEntries(next) : undefined })
  }
  return (
    <div className="props__own">
      <details className="fold" open={isOpen} onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}>
        <summary>
          <span className="question__label">{text.outcomes}</span>
          <span className="fold__state">{changes ? text.changes : text.changesNothing}</span>
          <Icon name="menu" />
        </summary>
        <div className="fold__body">
          {isJumping && (
            <p className="then__head" aria-hidden="true">
              <span>{text.withAnswer}</span>
              <span>{text.atTheEnd}</span>
            </p>
          )}
          <ul className="then">
            {outcomes.map(({ id, label, changed }) => (
              <li key={id} className="then__row">
                <span className="then__answer">{label}</span>
                {isJumping && (
                  <select
                    className="input then__to"
                    id={ids.jump(id)}
                    aria-label={text.atTheEndWith(label)}
                    value={jumps.get(id) ?? ''}
                    onChange={({ target }) => go(id, target.value)}
                  >
                    <option value="">{text.goOn}</option>
                    <Targets form={form} page={page} chosen={jumps.get(id)} />
                  </select>
                )}
                <ChangedList {...changed} text={text.appears} />
              </li>
            ))}
          </ul>
          <ChangedList {...others} text={text.dependsToo} />
          {offered.length > 0 && <ShownList shown={offered} text={text.offered.isSource} />}
          {used}
          {problem && problem.check === undefined && !problem.isOptions && !problem.isFormula && (
            <p className="question__error">
              <Icon name="alert" />
              <span>
                <span className="visually-hidden">{messages.fill.error}</span> {problem.what}
              </span>
            </p>
          )}
          <p className="prop__help">
            {other ? (
              <>
                {text.otherDecides}{' '}
                <button type="button" className="link-button" onClick={() => show(other.id)}>
                  {nameOf({ kind: 'question', part: other })}
                </button>
              </>
            ) : (
              `${isJumping ? `${text.endHelp} ` : ''}${text.outcomesHelp}`
            )}
          </p>
        </div>
      </details>
    </div>
  )
}
