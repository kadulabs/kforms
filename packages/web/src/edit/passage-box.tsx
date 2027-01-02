import { type Condition, checksOf, mistakeIn, newPassage, type Passage } from '@kaduforms/core'
import { use, useId, useRef } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { sourcesFor } from './branches.ts'
import { ConditionFields, usualCheck, withQuestions } from './condition.tsx'
import { EditorContext, useEditor } from './context.ts'
import type { FormData } from './datum-names.ts'
import { PickProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { Box } from './rich-box.tsx'
import type { LookTools } from './use-look.ts'

const text = messages.edit.letters.passage

interface Props {
  tools: LookTools
  data: FormData
  onDone: () => void
}

/** What something that is chosen begins with. Nothing, if there is still nothing to ask for, or outside the editor. */
export function useNewPassage(): () => Passage | undefined {
  const form = use(EditorContext)?.state.form
  return () => {
    const usual = form && usualCheck(withQuestions(sourcesFor(form)))
    return usual && newPassage(usual)
  }
}

/** With which answers it is written. */
export function PassageBox({ tools, data, onDone }: Props) {
  const { form } = useEditor().state
  const { chosen, setCondition, removePassage } = tools
  const sources = withQuestions(sourcesFor(form))
  const { id, showIf } = chosen.passage ?? {}
  if (id === undefined) return null
  const change = (next: Condition) => setCondition({ id, showIf: next }, data.say(next))
  const usual = usualCheck(sources)
  const problemIn = (index: number) => {
    const check = checksOf(showIf)[index]!
    const source = sources.flatMap(({ questions }) => questions).find((each) => each.id === check.question)
    const { code } = (source && mistakeIn(check, source)) ?? {}
    return code && code !== 'no-answers'
      ? messages.publish.mistakes.ofBranches[code as keyof typeof messages.publish.mistakes.ofBranches]
      : undefined
  }
  return (
    <Box
      role="dialog"
      label={text.title}
      className="passage-box"
      first={`#${ids.condition()}`}
      onDone={onDone}
    >
      {showIf ? (
        <ConditionFields
          condition={showIf}
          name="showIf"
          sources={sources}
          problemIn={problemIn}
          onChange={(next) => next && change(next)}
        />
      ) : (
        usual && (
          <button type="button" className="choices__add" data-first onClick={() => change(usual)}>
            <Icon name="plus" />
            {text.again}
          </button>
        )
      )}
      <p className="prop__help">{text.help}</p>
      <div className="format-box__foot">
        <button type="button" className="button button--primary" onClick={onDone}>
          {text.done}
        </button>
        <button
          type="button"
          className="link-button"
          onClick={() => {
            removePassage()
            onDone()
          }}
        >
          {text.remove}
        </button>
      </div>
    </Box>
  )
}

/** In another language: which one of the original it is. With the mouse, to choose is to finish. */
export function PassagePicker({ tools, data, passages, onDone }: Props & { passages: Passage[] }) {
  const id = useId()
  const isPressed = useRef(false)
  const { chosen, putPassage, removePassage } = tools
  return (
    <Box
      role="dialog"
      label={text.title}
      className="passage-box"
      onDone={onDone}
      onKeyDown={(event) => {
        isPressed.current = false
        if (event.key !== 'Enter') return
        event.preventDefault()
        onDone()
      }}
    >
      <div role="presentation" onPointerDown={() => (isPressed.current = true)}>
        <PickProperty
          id={id}
          label={text.asInOriginal}
          names={{
            [always]: text.always,
            ...Object.fromEntries(passages.map((each) => [each.id, data.say(each.showIf).said])),
          }}
          value={chosen.passage?.id ?? always}
          onChange={(name) => {
            const passage = passages.find((each) => each.id === name)
            if (passage) putPassage(passage, data.say(passage.showIf))
            else removePassage()
            if (isPressed.current) onDone()
          }}
        />
      </div>
    </Box>
  )
}
/** It cannot be the identifier of any. */
const always = '#always'
