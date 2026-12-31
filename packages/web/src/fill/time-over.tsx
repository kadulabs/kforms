import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import type { Sending } from './send-button.tsx'

const text = messages.fill.time.over

/** In the place of the questions, while what there was is sent. If it cannot be, the server sends what it already had. */
export function TimeOver({ isSending, problem, onSend }: Sending & { onSend: () => void }) {
  return (
    <div className="block block--fit">
      <div className="message" role="status">
        <h2 className="message__title">{text.title}</h2>
        <p className="message__text">{isSending || !problem ? text.sending : text.failed}</p>
        {!isSending &&
          problem &&
          (problem === 'signed-out' ? (
            <a className="button" href={signInAddress(location.href)}>
              {messages.send.signIn}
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
