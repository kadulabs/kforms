import { statesOf, wordsOf } from '@kaduforms/core'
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

const States = () => (
  <div className="prop">
    <h3 className="question__label">{text.states}</h3>
    <ul className="stages">
      {statesOf({ request: true }).map(({ id }) => (
        <li key={id}>
          <StateName state={id} />
          <p className="prop__help">{wordsOf().states[id].meaning}</p>
        </li>
      ))}
    </ul>
    <p className="prop__help">{text.statesHelp}</p>
  </div>
)

/** Who reviews them, and whether who sends one can know in what state it is. */
function WhoSees() {
  const { slug, needsAccount, isAnonymous } = useManagedForm()
  const isKnown = needsAccount && !isAnonymous
  return (
    <div className="prop">
      <h3 className="question__label">{text.who}</h3>
      <p>
        {text.reviewers}{' '}
        <Link className="link-button points__link" to={`/manage/${slug}/members`}>
          {text.seeMembers}
        </Link>
      </p>
      {isKnown ? (
        <p>{text.isSeen}</p>
      ) : (
        <div className="notice notice--changed">
          <p>{isAnonymous ? text.isAnonymous : text.noAccount}</p>
          <Link className="link-button" to={`/manage/${slug}/settings`}>
            {text.change}
          </Link>
        </div>
      )}
    </div>
  )
}
