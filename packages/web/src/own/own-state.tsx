import type { AnsweredForm } from '@kaduforms/api'
import { questionsOf, wordsOf } from '@kaduforms/core'
import { Link } from 'react-router'
import { Contact } from '../fill/form-card.tsx'
import { AskedList } from '../pages/asked-list.tsx'
import { Stays } from '../pages/request-state.tsx'
import { deadline } from '../when.ts'
import { useTranslated, useWords } from '../words/reading-in.tsx'
import { Withdrawing } from './withdrawing.tsx'

/** In which state a request is, what that means, and in which ones it was before. */
export function OwnState({
  stateChanges = [],
  correction,
  canWithdraw,
  form: whole,
  address,
}: Pick<AnsweredForm, 'stateChanges' | 'correction' | 'canWithdraw' | 'form'> & { address: string }) {
  const { fill, language, own } = useWords()
  const form = useTranslated(whole)
  const [now] = stateChanges
  const contact = form.contact?.trim()
  const questions = questionsOf(form.pages)
  if (!now) return null
  // What the usual one means is not what one with another name means.
  const meaning = now.meaning ?? (now.label ? undefined : wordsOf(language).states[now.kind].meaning)
  return (
    <section
      className={`block block--fit standing${correction && !correction.isOver ? ' standing--to-correct' : ''}`}
      aria-labelledby="standing"
    >
      <h2 className="block__title" id="standing">
        {own.request.title}
      </h2>
      <Stays
        stays={stateChanges.map(({ kind, label, at, message, asked, isYours }) => ({
          at,
          message,
          state: { kind, ...(label !== undefined && { label }) },
          // That it is withdrawn already says who has done it.
          ...(isYours && {
            ...(kind !== 'withdrawn' && { by: own.request.yours }),
            saidBy: own.request.yourMessage,
          }),
          more: asked && <AskedList asked={asked} questions={questions} />,
        }))}
      >
        {correction ? <ToDo {...correction} /> : meaning && <p>{meaning}</p>}
      </Stays>
      {(contact || canWithdraw) && (
        <div className="standing__foot">
          {contact && (
            <p className="standing__contact">
              {fill.contact}: <Contact contact={contact} />
            </p>
          )}
          {canWithdraw && <Withdrawing address={address} />}
        </div>
      )}
    </section>
  )
}

/** Until when it can be corrected, and where. */
function ToDo({ until, isOver }: NonNullable<AnsweredForm['correction']>) {
  const words = useWords()
  const { request: text } = words.own
  const when = deadline(new Date(until), words)
  if (isOver) return <p>{text.isLate(when)}</p>
  return (
    <div className="standing__do">
      <p>
        {wordsOf(words.language).states.correcting.meaning} <strong>{text.until(when)}</strong>
      </p>
      <Link className="button button--primary" to="change">
        {text.correct}
      </Link>
    </div>
  )
}
