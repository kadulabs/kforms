import { useState } from 'react'
import { useNavigate } from 'react-router'
import { withdraw } from '../api.ts'
import { Asking } from '../pages/asking.tsx'
import { useWords } from '../words/reading-in.tsx'
import type { Just } from './just-changed.tsx'

/** For who no longer wants what it asked for. Its page is then read again, with what has happened. */
export function Withdrawing({ address }: { address: string }) {
  const { withdraw: text } = useWords().own.request
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const [message, setMessage] = useState('')
  const confirm = async () => {
    const isDone = await withdraw(address, message)
    const just: Just = { withdrawal: isDone ? 'done' : 'late' }
    await navigate('.', { replace: true, state: { change: just } })
  }
  return (
    <>
      <button type="button" className="button" onClick={() => setIsAsking(true)}>
        {text.action}
      </button>
      {isAsking && (
        <Asking
          isForm
          text={text}
          title={text.ask}
          detail={text.detail}
          action={text.action}
          onConfirm={confirm}
          onClose={() => setIsAsking(false)}
        >
          <div className="prop">
            <label className="question__label" htmlFor="why-withdrawn">
              {text.why}
            </label>
            <textarea
              className="input"
              id="why-withdrawn"
              rows={3}
              maxLength={2000}
              value={message}
              onChange={({ target }) => setMessage(target.value)}
            />
          </div>
        </Asking>
      )}
    </>
  )
}
