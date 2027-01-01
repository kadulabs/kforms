import { emailQuestionOf, statesOf, wordsOf } from '@kaduforms/core'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { StateName } from '../pages/request-state.tsx'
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

function States() {
  const { allowsWithdrawal } = useManagedForm()
  const states = statesOf({ request: true }).filter(({ id }) => allowsWithdrawal || id !== 'withdrawn')
  return (
    <div className="prop">
      <h3 className="question__label">{text.states}</h3>
      <ul className="stages">
        {states.map(({ id }) => (
          <li key={id}>
            <StateName state={id} />
            <p className="prop__help">{wordsOf().states[id].meaning}</p>
          </li>
        ))}
      </ul>
      <p className="prop__help">{text.statesHelp}</p>
    </div>
  )
}

/** Who reviews them, and how who sends one knows in which state it is. */
function WhoSees() {
  const { slug, needsAccount, isAnonymous, notified } = useManagedForm()
  const { form } = useEditor().state
  const isKnown = needsAccount && !isAnonymous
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
