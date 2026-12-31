import type { Regraded } from '@kaduforms/api'
import type { KeyChange } from '@kaduforms/core'
import { CheckProperty, PickProperty } from '../edit/fields.tsx'
import { changedKey } from '../edit/changed-key.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.publish.regrading

/** What is chosen of what has already been answered. */
export interface Again {
  isAgain: boolean
  isTold: boolean
}

interface Props extends Again {
  changes: KeyChange[]
  /** What would happen. */
  found: Regraded
  onChange: (again: Again) => void
}

/** Something else is right, and some people have already answered: whether what they answered is corrected again. */
export function Regrading({ changes, found, isAgain, isTold, onChange }: Props) {
  const { total, byHand, known, tellable } = found
  return (
    <section className="block block--short" aria-labelledby="regrading">
      <h3 className="block__title" id="regrading">
        {text.title(changes.length)}
      </h3>
      <div className="regrading">
        {changes.map((change) => {
          const { before, after } = changedKey(change)
          return (
            <div key={change.after.id}>
              <h4 className="regrading__question">{change.after.label}</h4>
              <dl className="key-change">
                <div>
                  <dt>{text.before}</dt>
                  <dd>{before}</dd>
                </div>
                <div>
                  <dt>{text.now}</dt>
                  <dd>
                    <Icon name="hit" />
                    {after}
                  </dd>
                </div>
              </dl>
            </div>
          )
        })}
        <PickProperty
          id="again"
          label={text.which(total)}
          names={text.names(total)}
          descriptions={{ again: text.again(found), stay: text.stay }}
          value={isAgain ? 'again' : 'stay'}
          onChange={(name) => onChange({ isAgain: name === 'again', isTold })}
        />
        {isAgain && byHand > 0 && <p>{text.byHand(byHand)}</p>}
        {isAgain && known > 0 && (
          <div className="notice notice--changed">
            <p>{text.known(known)}</p>
          </div>
        )}
        {isAgain && tellable > 0 && (
          <CheckProperty
            label={messages.release.publish.tell.name}
            help={text.tell(tellable)}
            isChecked={isTold}
            onChange={(isChecked) => onChange({ isAgain, isTold: isChecked })}
          />
        )}
      </div>
    </section>
  )
}
