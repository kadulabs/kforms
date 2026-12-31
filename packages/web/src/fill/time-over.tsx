import { signInAddress } from '../api.ts'
import { useWords } from '../words/reading-in.tsx'
import type { Sending } from './send-button.tsx'

/** In the place of the questions, while what there was is sent. If it cannot be, the server sends what it already had. */
export function TimeOver({ isSending, problem, onSend }: Sending & { onSend: () => void }) {
  const { fill, send } = useWords()
  const text = fill.time.over
  return (
    <div className="block block--fit">
      <div className="message" role="status">
        <h2 className="message__title">{text.title}</h2>
        <p className="message__text">{isSending || !problem ? text.sending : text.failed}</p>
        {!isSending &&
          problem &&
          (problem === 'signed-out' ? (
            <a className="button" href={signInAddress(location.href)}>
              {send.signIn}
            </a>
          ) : (
            <button type="button" className="button" onClick={onSend}>
              {text.again}
            </button>
          ))}
      </div>
    </div>
  )
}
