import {
  addState,
  changeState,
  emailQuestionOf,
  isOwnKind,
  longestStateName,
  mostOwnStates,
  type OwnKind,
  type OwnState,
  removeState,
  renameUsual,
  type UsualState,
  usualStates,
  wordsOf,
} from '@kaduforms/core'
import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { knowsWho } from '../manage/knows-who.ts'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { StateIcon, StateName } from '../pages/request-state.tsx'
import { Clash } from './company.tsx'
import { useEditor } from './context.ts'
import { CheckProperty } from './fields.tsx'
import { ids } from './ids.ts'

const text = messages.edit.request

/** On the right: whether the form is a request, and in which states it can be. */
export function RequestProperties() {
  const { state, writeForm } = useEditor()
  const { request = false, quiz } = state.form
  return (
    <>
      <CheckProperty
        id={ids.firstProperty}
        label={text.isRequest}
        help={text.isRequestHelp}
        // If it is already both things, this is the way out.
        whyNot={quiz && !request ? text.isQuiz : undefined}
        isChecked={request}
        onChange={(isRequest) => writeForm({ request: isRequest || undefined })}
      />
      {request ? (
        <>
          <div className="props__own">
            <States />
          </div>
          <div className="props__own">
            <WhoSees />
          </div>
        </>
      ) : (
        <p className="prop__help">{text.whatFor}</p>
      )}
    </>
  )
}

/** In which ones it can be. The ones in which who reviews it puts it can have another name, and there can be several like them. */
function States() {
  const { allowsWithdrawal } = useManagedForm()
  const { state, writeStates } = useEditor()
  const { form } = state
  const { requestStates: own = [] } = form
  const focusNext = useRef<string>(undefined)
  useLayoutEffect(() => {
    if (!focusNext.current) return
    document.getElementById(focusNext.current)?.focus()
    focusNext.current = undefined
  })
  const rename = (kind: OwnKind) => {
    focusNext.current = ids.state(kind)
    writeStates(renameUsual(form, kind))
  }
  const add = (kind: OwnKind) => {
    const next = addState(form, kind)
    focusNext.current = ids.state(next.requestStates!.at(-1)!.id)
    writeStates(next)
  }
  const remove = ({ id, kind }: OwnState) => {
    const ofKind = own.filter((each) => each.kind === kind)
    const index = ofKind.findIndex((each) => each.id === id)
    const near = ofKind[index + 1] ?? ofKind[index - 1]
    focusNext.current = near ? ids.state(near.id) : ids.ownState(kind)
    writeStates(removeState(form, id))
  }
  return (
    <div className="prop">
      <h3 className="question__label">{text.states}</h3>
      <ul className="stages">
        {usualStates
          .filter((kind) => allowsWithdrawal || kind !== 'withdrawn')
          .map((kind) => {
            const ofKind = own.filter((each) => each.kind === kind)
            return (
              <li key={kind}>
                {ofKind.length === 0 && <Usual kind={kind} />}
                {ofKind.map((each, index) => (
                  <Own
                    key={each.id}
                    state={each}
                    number={index + 1}
                    onChange={(changes) =>
                      writeStates(
                        changeState(form, each.id, changes),
                        `${each.id} ${Object.keys(changes).join()}`,
                      )
                    }
                    onRemove={() => remove(each)}
                  />
                ))}
                {isOwnKind(kind) && (
                  <p className="stages__do">
                    {ofKind.length === 0 && (
                      <button
                        type="button"
                        className="link-button"
                        id={ids.ownState(kind)}
                        onClick={() => rename(kind)}
                      >
                        {text.rename}
                        <span className="visually-hidden"> «{wordsOf().states[kind].name}»</span>
                      </button>
                    )}
                    {own.length < mostOwnStates && (
                      <button type="button" className="link-button" onClick={() => add(kind)}>
                        {text.add}
                        <span className="visually-hidden">{text.like(wordsOf().states[kind].name)}</span>
                      </button>
                    )}
                  </p>
                )}
              </li>
            )
          })}
      </ul>
      <p className="prop__help">
        {text.statesHelp}
        {own.length > 0 && ` ${text.ownHelp}`}
      </p>
    </div>
  )
}

const Usual = ({ kind }: { kind: UsualState }) => (
  <>
    <StateName state={{ kind }} />
    <p className="prop__help">{wordsOf().states[kind].meaning}</p>
  </>
)

interface OwnProps {
  state: OwnState
  /** Its place among the ones of its kind. */
  number: number
  onChange: (changes: { label?: string; meaning?: string | undefined }) => void
  onRemove: () => void
}

/** One that the form gives: how it is called, and what it means. */
function Own({ state: { id, kind, label, meaning = '' }, number, onChange, onRemove }: OwnProps) {
  const place = text.state(text.ofKind[kind], number)
  const name = label.trim() || place
  const field = ids.state(id)
  return (
    <div className="stages__own">
      <span className={`state state--${kind}`}>
        <StateIcon kind={kind} />
      </span>
      <div className="choice choice--form">
        <input
          className="input"
          id={field}
          type="text"
          autoComplete="off"
          maxLength={longestStateName}
          aria-label={place}
          value={label}
          onChange={({ target }) => onChange({ label: target.value })}
        />
        <IconButton icon="remove" label={text.remove} longLabel={text.removeThat(name)} onPress={onRemove} />
        <Clash className="choice__clash" field={field} />
        <textarea
          className="input choice__more"
          id={ids.moreOf(field)}
          rows={1}
          maxLength={500}
          aria-label={text.meaning(name)}
          placeholder={text.meaningHint}
          value={meaning}
          onChange={({ target }) =>
            onChange({ meaning: target.value.replace(/\s*[\r\n]+\s*/g, ' ') || undefined })
          }
        />
        <Clash className="choice__clash" field={ids.moreOf(field)} />
      </div>
    </div>
  )
}

/** Who reviews them, and how who sends one knows in which state it is. */
function WhoSees() {
  const managed = useManagedForm()
  const { slug, isAnonymous, notified } = managed
  const { form } = useEditor().state
  const isKnown = knowsWho(managed)
  const sendsEmail = notified !== undefined
  return (
    <div className="prop">
      <h3 className="question__label">{text.who}</h3>
      <p>
        {text.reviewers}{' '}
        <Link className="link-button points__link" to={`/manage/${slug}/members`}>
          {text.seeMembers}
        </Link>
      </p>
      <p>{isKnown ? text.isSeen : isAnonymous ? text.isAnonymous : text.noAccount}</p>
      {sendsEmail && <p>{isKnown ? text.byEmail : text.byEmailIn(emailQuestionOf(form)?.label.trim())}</p>}
      {!isKnown && (
        <p>
          <Link className="link-button points__link" to={`/manage/${slug}/settings`}>
            {text.change}
          </Link>
        </p>
      )}
    </div>
  )
}
