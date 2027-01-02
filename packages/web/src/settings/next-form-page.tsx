import type { ManagedForm, NextFormChoice, NextFormDraft } from '@kaduforms/api'
import {
  type Brought,
  canBegin,
  canBring,
  ownNumber,
  proposeBrought,
  type Question,
  questionsOf,
  questionsToBring,
  simplified,
  teamQuestionsOf,
  withoutWho,
} from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { chooseNextForm } from '../api.ts'
import { CheckProperty, OptionText } from '../edit/fields.tsx'
import { nameOf, nameOfState } from '../edit/names.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { useLeaving } from '../manage/leaving.ts'
import { Confirm } from '../manage/confirm.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'

const text = messages.nextForms
/** The ones that are seen without asking for the rest. */
const firstOnes = 20

const titleOf = (title: string) => title.trim() || messages.myForms.untitled

function Back({ to }: { to: string }) {
  return (
    <Link className="back" to={to}>
      <Icon name="back" />
      {to.endsWith('/next') ? text.choose.back : messages.settings.title}
    </Link>
  )
}

/** The ones that can still be chosen. */
export interface ToChoose {
  forms: ManagedForm[]
}

/** Which one goes after this one. How it begins is decided in the next page. */
export function ChooseNextPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { forms } = useLoaderData<ToChoose>()
  const [sought, setSought] = useState('')
  const [isWhole, setIsWhole] = useState(false)
  const found = forms.filter((form) => simplified(form.title).includes(simplified(sought.trim())))
  const shown = isWhole ? found : found.slice(0, firstOnes)
  return (
    <main className="page page--list page--passing">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Back to={`/manage/${slug}/settings`} />
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.choose.title}</h2>
        <p className="page__text">{text.detail}</p>
      </div>
      <section className="block" aria-label={text.choose.list}>
        {forms.length === 0 ? (
          <EmptyMessage icon="form-open" title={text.choose.nothing} detail={text.choose.nothingDetail} />
        ) : (
          <>
            <div className="after__search">
              <search className="search">
                <Icon name="search" />
                <input
                  className="input"
                  type="search"
                  aria-label={text.choose.search}
                  placeholder={text.choose.search}
                  value={sought}
                  onChange={({ target }) => setSought(target.value)}
                />
              </search>
              <p className="visually-hidden" role="status">
                {sought.trim() && text.choose.found(found.length)}
              </p>
            </div>
            {found.length === 0 && <p className="after__more">{text.choose.none}</p>}
            <ul className="after__forms">
              {shown.map((form) => (
                <li key={form.slug}>
                  <Link to={form.slug}>{titleOf(form.title)}</Link>
                  <FormState state={form.state} />
                </li>
              ))}
            </ul>
            {shown.length < found.length && (
              <p className="after__more">
                <button type="button" className="link-button" onClick={() => setIsWhole(true)}>
                  {text.choose.rest(found.length - shown.length)}
                </button>
              </p>
            )}
          </>
        )}
      </section>
    </main>
  )
}

/** When it is offered, and with what it begins. */
export function NextFormPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const draft = useLoaderData<NextFormDraft & { slug: string }>()
  const { form, next, state, states, unlinked, choice } = draft
  const navigate = useNavigate()
  const settings = `/manage/${slug}/settings`
  const nextTitle = titleOf(next.title)

  const [first] = useState(() => firstChoice(draft))
  const [isLater, setIsLater] = useState(first.states !== undefined)
  const [chosen, setChosen] = useState(
    first.states ?? states.filter(({ kind }) => kind === 'accepted').map(({ id }) => id),
  )
  const [brought, setBrought] = useState(first.brought)
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed'>()
  const [isMissing, setIsMissing] = useState(false)
  const whenField = useRef<HTMLFieldSetElement>(null)

  const now: NextFormChoice = { ...(isLater && { states: chosen }), brought }
  const isDirty = JSON.stringify(now) !== JSON.stringify(first)
  const blocker = useLeaving(isDirty && status !== 'saving' && status !== 'saved')

  const save = async () => {
    if (status === 'saving') return
    if (isLater && chosen.length === 0) {
      flushSync(() => setIsMissing(true))
      whenField.current!.querySelector<HTMLElement>('[type=checkbox]')!.focus()
      return
    }
    // What is left behind is already kept.
    flushSync(() => setStatus('saving'))
    try {
      await chooseNextForm(slug, draft.slug, now)
      sayNext({ text: text.saved(nextTitle) })
      await navigate(settings)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <main className="page page--list page--passing">
      <title>{`${text.one.title(nextTitle)} · ${title} · ${institution}`}</title>
      <Back to={choice ? settings : `${settings}/next`} />
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.one.title(nextTitle)}</h2>
        {state !== 'open' && (
          <p className="after__state">
            <FormState state={state} /> {text.notNow}
          </p>
        )}
      </div>
      <div className="passing">
        {states.length > 0 && (
          <section className="block" aria-labelledby="when">
            <h3 className="block__title" id="when">
              {text.one.when}
            </h3>
            <fieldset ref={whenField} className="props after__when" aria-labelledby="when">
              <div className="options">
                {[false, true].map((later) => (
                  <label key={`${later}`} className="option">
                    <input
                      className="option__mark"
                      type="radio"
                      name="when"
                      checked={isLater === later}
                      onChange={() => setIsLater(later)}
                    />
                    <OptionText name={later ? text.one.later : text.one.now} />
                  </label>
                ))}
              </div>
              {isLater && (
                <div className="options after__states" role="group" aria-label={text.one.states}>
                  {states.map((each) => (
                    <CheckProperty
                      key={each.id}
                      label={nameOfState(form, each)}
                      isChecked={chosen.includes(each.id)}
                      onChange={(isChecked) => {
                        setIsMissing(false)
                        setChosen(
                          states
                            .map(({ id }) => id)
                            .filter((id) => (id === each.id ? isChecked : chosen.includes(id))),
                        )
                      }}
                    />
                  ))}
                </div>
              )}
              <div role="alert">
                {isMissing && (
                  <p className="question__error">
                    <Icon name="alert" />
                    <span>{text.one.noState}</span>
                  </p>
                )}
              </div>
            </fieldset>
          </section>
        )}
        <WhatItBrings draft={draft} brought={brought} onChange={setBrought} />
        <section className="block" aria-labelledby="linked">
          <h3 className="block__title" id="linked">
            {text.one.linked}
          </h3>
          <div className="sharing__part">
            <p>{unlinked ? text.one.unlinked[unlinked](nextTitle) : text.one.isLinked}</p>
          </div>
        </section>
        <div role="alert">
          {status === 'failed' && <p className="notice notice--problem">{messages.settings.failed}</p>}
        </div>
        <div className="passing__do">
          <Link className="button" to={settings}>
            {messages.confirm.cancel}
          </Link>
          <button
            type="button"
            className="button button--primary"
            aria-disabled={status === 'saving' || undefined}
            onClick={() => void save()}
          >
            {choice ? text.one.save : text.one.add}
          </button>
        </div>
      </div>
      {blocker.state === 'blocked' && (
        <Confirm
          title={messages.deliveries.one.leaving.title}
          detail={text.one.leaving}
          action={messages.deliveries.one.leaving.action}
          startsAtCancel
          onConfirm={async () => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </main>
  )
}

/** What is already decided, or what is probably wanted. */
function firstChoice({ form, next, states, unlinked, choice }: NextFormDraft): NextFormChoice {
  if (choice) return choice
  const accepted = states.filter(({ kind }) => kind === 'accepted').map(({ id }) => id)
  return {
    ...(accepted.length > 0 && { states: accepted }),
    brought: withoutWho(proposeBrought(form, next), unlinked),
  }
}

interface WhatProps {
  draft: NextFormDraft
  brought: Brought
  onChange: (brought: Brought) => void
}

/** Each question of the next form, with what it can begin with. */
function WhatItBrings({ draft: { form, next, unlinked, isHidden }, brought, onChange }: WhatProps) {
  const isAnonymous = unlinked === 'anonymous'
  const sources = isAnonymous ? [] : questionsToBring(form)
  const canSayNumber = unlinked !== 'anonymous' && unlinked !== 'account'
  const ofTeam = new Set(teamQuestionsOf(form).map(({ id }) => id))
  const all = questionsOf(next.pages)
  const suiting = all
    .filter(canBegin)
    .map((to) => ({ to, from: sources.filter((from) => canBring(to, from)) }))
    .filter(({ to, from }) => from.length > 0 || (to.type === 'text' && canSayNumber))
  const choose = (to: string, from: string) =>
    onChange(
      Object.fromEntries(
        suiting.flatMap(({ to: { id } }) => {
          const chosen = id === to ? from : brought[id]
          return chosen ? [[id, chosen]] : []
        }),
      ),
    )
  const left = all.length - suiting.length
  return (
    <section className="block" aria-labelledby="brought">
      <h3 className="block__title" id="brought">
        {text.one.begins}
      </h3>
      <div className="props">
        <p>
          {isHidden
            ? text.one.hidden
            : isAnonymous
              ? text.one.anonymous
              : suiting.length > 0
                ? text.one.beginsDetail
                : text.one.nothing}
        </p>
        {suiting.length > 0 && (
          <div className="after__questions">
            {suiting.map(({ to, from }) => (
              <div key={to.id} className="after__question">
                <label htmlFor={`begins-${to.id}`}>{nameOf({ kind: 'question', part: to })}</label>
                <select
                  id={`begins-${to.id}`}
                  className="input"
                  value={brought[to.id] ?? ''}
                  onChange={({ target }) => choose(to.id, target.value)}
                >
                  <option value="">{text.one.blank}</option>
                  <Sources questions={from.filter(({ id }) => !ofTeam.has(id))} />
                  {from.some(({ id }) => ofTeam.has(id)) && (
                    <optgroup label={text.one.ofTeam}>
                      <Sources questions={from.filter(({ id }) => ofTeam.has(id))} />
                    </optgroup>
                  )}
                  {to.type === 'text' && canSayNumber && <option value={ownNumber}>{text.one.number}</option>}
                </select>
              </div>
            ))}
          </div>
        )}
        {left > 0 && suiting.length > 0 && <p className="prop__help">{text.one.left(left)}</p>}
      </div>
    </section>
  )
}

const Sources = ({ questions }: { questions: Question[] }) =>
  questions.map((question) => (
    <option key={question.id} value={question.id}>
      {nameOf({ kind: 'question', part: question })}
    </option>
  ))
