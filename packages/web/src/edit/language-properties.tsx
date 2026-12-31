import { languageName, progressOf } from '@kaduforms/core'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { useEditor } from './context.ts'
import { CheckProperty, SelectProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { originals, titleOfLanguage, wordsIn } from './language-names.ts'
import { Done } from './language-progress.tsx'

const text = messages.edit.languages

/** On the right, with «Languages». */
export function LanguagesProperties() {
  const { state, writeForm } = useEditor()
  const { form } = state
  return (
    <>
      <SelectProperty
        id={ids.firstProperty}
        label={text.originalLanguage}
        help={text.originalHelp}
        value={form.language}
        onChange={(language) => writeForm({ language })}
      >
        {originals(form).map((language) => (
          <option key={language} value={language}>
            {titleOfLanguage(language)}
          </option>
        ))}
      </SelectProperty>
      <div className="props__own">
        {text.howItWorks.map((each) => (
          <p key={each} className="prop__help">
            {each}
          </p>
        ))}
      </div>
    </>
  )
}

/** On the right, with one of them. */
export function LanguageProperties({ language }: { language: string }) {
  const { state, offerLanguage } = useEditor()
  const { form } = state
  const progress = progressOf(form, language)
  const words = wordsIn(form, language)
  return (
    <>
      <Done progress={progress} />
      <CheckProperty
        label={text.offer}
        help={progress.missing > 0 ? text.offerPartly(languageName(form.language)) : text.offerWhole}
        isChecked={form.translations?.[language]?.offered ?? false}
        onChange={(isOffered) => offerLanguage(language, isOffered)}
      />
      <p className="props__line">
        <Icon name="languages" />
        <span>{text.words[words.are](words.name, languageName(language))}</span>
      </p>
      <MessagesApart language={language} />
      <div className="props__own">
        <Remove language={language} total={progress.total - progress.missing} />
      </div>
    </>
  )
}

/** What is said in the settings is not in the form, and it would be forgotten. */
function MessagesApart({ language }: { language: string }) {
  const { slug, closedMessage, closedMessageIn, finalMessage, finalMessageIn } = useManagedForm()
  const isMissing =
    (closedMessage !== undefined && closedMessageIn[language] === undefined) ||
    (finalMessage !== undefined && finalMessageIn[language] === undefined)
  if (!isMissing) return null
  return (
    <p className="props__line">
      <Icon name="alert" />
      <span>
        {text.messagesApart(languageName(language))}{' '}
        <Link to={`/manage/${slug}/settings`}>{text.goToSettings}</Link>
      </span>
    </p>
  )
}

function Remove({ language, total }: { language: string; total: number }) {
  const { removeLanguage } = useEditor()
  const [isAsking, setIsAsking] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const wasAsking = useRef(false)
  useEffect(() => {
    if (isAsking) box.current?.focus()
    else if (wasAsking.current) button.current?.focus()
    wasAsking.current = isAsking
  }, [isAsking])
  const name = languageName(language)
  if (!isAsking)
    return (
      <button
        type="button"
        ref={button}
        className="choices__add"
        // Without anything written there is nothing to ask.
        onClick={() => (total > 0 ? setIsAsking(true) : removeLanguage(language))}
      >
        <Icon name="remove" />
        {text.remove(name)}
      </button>
    )
  return (
    <div ref={box} className="language-remove" role="group" aria-labelledby="remove-language" tabIndex={-1}>
      <strong id="remove-language">{text.removeAsk(name)}</strong>
      <p>{text.removeDetail(total, name)}</p>
      <div className="language-remove__actions">
        <button type="button" className="button button--danger" onClick={() => removeLanguage(language)}>
          {text.removeNow}
        </button>
        <button type="button" className="button" onClick={() => setIsAsking(false)}>
          {text.cancel}
        </button>
      </div>
    </div>
  )
}
