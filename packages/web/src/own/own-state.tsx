import type { AnsweredForm } from '@kaduforms/api'
import { wordsOf } from '@kaduforms/core'
import { Contact } from '../fill/form-card.tsx'
import { Stays } from '../pages/request-state.tsx'
import { useWords } from '../words/reading-in.tsx'

/** In which state a request is, what that means, and in which ones it was before. */
export function OwnState({ stateChanges = [], form }: Pick<AnsweredForm, 'stateChanges' | 'form'>) {
  const { fill, language, own } = useWords()
  const [now] = stateChanges
  const contact = form.contact?.trim()
  if (!now) return null
  return (
    <section className="block block--fit standing" aria-labelledby="standing">
      <h2 className="block__title" id="standing">
        {own.request.title}
      </h2>
      <Stays stays={stateChanges.map(({ id, ...stay }) => ({ ...stay, state: id }))}>
        <p>{wordsOf(language).states[now.id].meaning}</p>
      </Stays>
      {contact && (
        <p className="standing__contact">
          {fill.contact}: <Contact contact={contact} />
        </p>
      )}
    </section>
  )
}
