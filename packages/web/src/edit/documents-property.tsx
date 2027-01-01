import {
  type Block,
  change,
  documentProblem,
  findPart,
  type FormDocument,
  formatSize,
  largestDocument,
  mostDocuments,
  newDocument,
  type Question,
} from '@kaduforms/core'
import type { KeptDocument } from '@kaduforms/api'
import { useId, useRef, useState } from 'react'
import { type Refusal, sendDocument } from '../api.ts'
import { kindOfDocument } from '../fill/handouts.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { TextProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { buttonsOf, Chooser, SendingLine, WhatIsWrong } from './image-property.tsx'
import { useFocus } from './use-focus.ts'
import { useSending } from './use-sending.ts'

const text = messages.edit.properties.documents
const { problems } = text

const review = (file: File): string | undefined => {
  const { code } = documentProblem(file) ?? {}
  if (!code) return undefined
  return code === 'too-heavy'
    ? problems.heavy(largestDocument)
    : code === 'empty-file'
      ? problems.empty
      : problems.program
}

const whyNot = ({ status, error }: Refusal): string =>
  status === 413
    ? problems.heavy(largestDocument)
    : status === 429
      ? problems.tooMany
      : error === 'infected'
        ? problems.infected
        : error === 'other_kind'
          ? problems.program
          : error === 'no_files'
            ? problems.notHere
            : problems.failed

/** The documents of a question, or of a block, and how the next one is going. */
export function useDocuments(part: Question | Block) {
  const { write, update } = useEditor()
  const { id, documents = [] } = part
  const { files } = useInstallation()
  const buttons = buttonsOf(useId())
  const chooser = useRef<HTMLInputElement>(null)
  /** The one whose file is going to be another one. Without it, the one that is chosen is added. */
  const [replaced, setReplaced] = useState<string>()
  const focusOn = useFocus()
  const sender = useSending<KeptDocument>(
    { review, send: sendDocument, whyNot, failed: problems.failed },
    (kept) => {
      const added = newDocument(kept)
      focusOn(ids.documentTitle(replaced ?? added.id), buttons.cancel)
      update((form) => {
        const before = (findPart(form, id)?.part as Question | Block | undefined)?.documents ?? []
        const next = before.some((each) => each.id === replaced)
          ? before.map((each) => (each.id === replaced ? { ...each, ...kept } : each))
          : [...before, added]
        return change(form, id, { documents: next })
      })
    },
  )
  const choose = (which?: string) => {
    setReplaced(which)
    chooser.current?.click()
  }
  const set = (next: FormDocument[], field?: string) =>
    write(id, { documents: next.length > 0 ? next : undefined }, field)
  return {
    documents,
    /** Without an antivirus, nobody can send a file. */
    canAdd: files !== undefined,
    isUsed: documents.length > 0 || Boolean(sender.sending ?? sender.problem),
    buttons,
    chooser,
    replaced,
    sender,
    focusOn,
    choose,
    set,
  }
}

type InPart = ReturnType<typeof useDocuments>

/** When there are none, the button is beside the ones of the image and the video. */
export function DocumentsProperty(inPart: InPart) {
  const { documents, canAdd, isUsed, buttons, chooser, replaced, sender, focusOn, choose, set } = inPart
  const label = useId()
  const { sending, problem } = sender
  const inItsPlace = documents.some(({ id }) => id === replaced)
  const line = sending && (
    <SendingLine
      icon="sheet"
      sending={sending}
      id={buttons.cancel}
      onCancel={() => {
        focusOn(inItsPlace ? changeId(replaced!) : buttons.add)
        sender.cancel()
      }}
    />
  )
  return (
    <>
      <Chooser
        chooser={chooser}
        onChoose={(file) => {
          focusOn(buttons.cancel)
          sender.send(file)
        }}
      />
      {isUsed && (
        <div className="props__own" role="group" aria-labelledby={label}>
          <p className="question__label" id={label}>
            {text.title}
          </p>
          {documents.map((document) => (
            <div key={document.id} className="handout-edited">
              {(document.id === replaced && line) || (
                <Kept
                  document={document}
                  canChange={canAdd && !sending}
                  onChange={() => choose(document.id)}
                  onRemove={() => {
                    focusOn(buttons.add)
                    set(documents.filter(({ id }) => id !== document.id))
                  }}
                />
              )}
              <TextProperty
                id={ids.documentTitle(document.id)}
                label={text.name}
                help={text.nameHelp}
                value={document.title}
                onChange={(title) =>
                  set(
                    documents.map((each) => (each.id === document.id ? { ...each, title } : each)),
                    `document-${document.id}`,
                  )
                }
              />
            </div>
          ))}
          {!inItsPlace && line}
          <WhatIsWrong problem={problem} />
          {canAdd && !sending && documents.length < mostDocuments && (
            <button type="button" className="choices__add" id={buttons.add} onClick={() => choose()}>
              <Icon name="sheet" />
              {documents.length > 0 ? text.another : text.add}
            </button>
          )}
          {documents.length >= mostDocuments && <p className="prop__help">{text.most(mostDocuments)}</p>}
        </div>
      )}
    </>
  )
}

const changeId = (document: string) => `${ids.documentTitle(document)}-change`

interface KeptProps {
  document: FormDocument
  canChange: boolean
  onChange: () => void
  onRemove: () => void
}

const Kept = ({ document, canChange, onChange, onRemove }: KeptProps) => (
  <div className="media__one">
    <span className="media__thumb">
      <Icon name="sheet" />
    </span>
    <span className="media__name">
      {document.name}
      <small>{[kindOfDocument(document), formatSize(document.size)].filter(Boolean).join(', ')}</small>
    </span>
    <span className="media__actions">
      {canChange && (
        <button
          type="button"
          className="link-button"
          id={changeId(document.id)}
          aria-label={text.changeThat(document.name)}
          onClick={onChange}
        >
          {text.change}
        </button>
      )}
      <button
        type="button"
        className="link-button"
        aria-label={text.removeThat(document.name)}
        onClick={onRemove}
      >
        {text.remove}
      </button>
    </span>
  </div>
)
