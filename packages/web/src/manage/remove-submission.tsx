import { useState } from 'react'
import { useNavigate } from 'react-router'
import { removeSubmission, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { sayNext } from './notice-line.tsx'

const text = messages.removal

interface Props {
  number: string
  /** It is known who has sent it. */
  hasPerson: boolean
  /** Where to go then. */
  next: string
}

export function RemoveSubmission({ number, hasPerson, next }: Props) {
  const { slug, state, needsAccount, isOnce, isAnonymous } = useManagedForm()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const isOnlyOne = needsAccount && isOnce && state !== 'closed' && state !== 'delivered'
  const remove = async () => {
    try {
      await removeSubmission(slug, number)
    } catch (error) {
      // Somebody else has done it.
      if (statusOf(error) !== 404) throw error
    }
    sayNext({
      text: (
        <>
          {text.removedOne} <span className="removed__number">{number}</span>.
        </>
      ),
    })
    // There is nothing to go back to.
    await navigate(next, { replace: true })
  }
  return (
    <>
      <button
        type="button"
        className="button button--remove"
        aria-haspopup="dialog"
        onClick={() => setIsAsking(true)}
      >
        <Icon name="remove" />
        <span className="button__text">{text.remove}</span>
      </button>
      {isAsking && (
        <Confirm
          isFinal
          title={text.askOne(number)}
          detail={
            <>
              <strong>{text.isFinalOne}.</strong>
              {isOnlyOne && hasPerson && ` ${text.canAnswerAgain}`}
              {isOnlyOne && !hasPerson && isAnonymous && ` ${text.cannotAnswerAgain}`}
            </>
          }
          action={text.remove}
          onConfirm={remove}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
