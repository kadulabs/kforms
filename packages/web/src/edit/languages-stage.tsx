import { languageName, progressOf, textsToTranslate, wordLanguageOf } from '@kaduforms/core'
import { useState } from 'react'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { placeOfLanguage } from './history.ts'
import { ids } from './ids.ts'
import { languagesToAdd, titleOfLanguage, translatedTo } from './language-names.ts'
import { Done } from './language-progress.tsx'

const text = messages.edit.languages

/** In the middle, with «Languages»: the ones that there are, and how much of each one. */
export function LanguagesStage() {
  const { state } = useEditor()
  const { form } = state
  return (
    <section className="editor__form" id={ids.form} aria-label={text.ofForm} tabIndex={-1}>
      <div className="page__head">
        <h2>{text.title}</h2>
        <p className="page__note">{text.texts(textsToTranslate(form).length)}</p>
      </div>
      <div className="block block--short">
        <ul>
          <li className="language">
            <span className="language__name">{titleOfLanguage(form.language)}</span>
            <span className="language__state">{text.original}</span>
          </li>
          {translatedTo(form).map((language) => (
            <Language key={language} language={language} />
          ))}
        </ul>
        <AddLanguage />
      </div>
    </section>
  )
}

function Language({ language }: { language: string }) {
  const { state, show } = useEditor()
  const progress = progressOf(state.form, language)
  const { missing, old } = progress
  const isOffered = state.form.translations?.[language]?.offered
  return (
    <li className="language">
      <button
        type="button"
        className="language__name"
        id={ids.pick(placeOfLanguage(language))}
        onClick={() => show(placeOfLanguage(language))}
      >
        {titleOfLanguage(language)}
      </button>
      <Done progress={progress} />
      <span className="language__state">
        {missing > 0 && (
          <>
            <strong>{text.missing(missing)}</strong>
            {' · '}
          </>
        )}
        {old > 0 && (
          <>
            <strong>{text.old(old)}</strong>
            {' · '}
          </>
        )}
        {missing + old === 0 && `${text.upToDate} · `}
        {isOffered ? text.offered : text.notOffered}
      </span>
    </li>
  )
}

function AddLanguage() {
  const { state, addLanguage } = useEditor()
  const { form } = state
  const { withWords, frequent, others } = languagesToAdd(form)
  const [isAsked, setIsAsked] = useState(false)
  const [other, setOther] = useState('')
  return (
    <Menu
      className="add-last languages-add"
      summary={
        <>
          <Icon name="plus" />
          <span>{text.add}</span>
        </>
      }
    >
      {(close) => {
        const add = (language: string) => {
          close()
          setIsAsked(false)
          setOther('')
          addLanguage(language)
        }
        const items = (languages: string[]) =>
          languages.map((language) => (
            <li key={language}>
              <button type="button" className="menu__item" onClick={() => add(language)}>
                {titleOfLanguage(language)}
              </button>
            </li>
          ))
        return (
          <>
            {withWords.length > 0 && (
              <>
                <p className="menu__note">{text.withWords}</p>
                <ul>{items(withWords)}</ul>
              </>
            )}
            <p className="menu__note">{text.withoutWords(languageName(wordLanguageOf(form.language)))}</p>
            <ul>
              {items(frequent)}
              <li>
                <button
                  type="button"
                  className="menu__item"
                  aria-expanded={isAsked}
                  onClick={() => setIsAsked(!isAsked)}
                >
                  {text.another}
                </button>
              </li>
            </ul>
            {isAsked && (
              <div className="languages-add__other">
                <select
                  className="input"
                  aria-label={text.anotherName}
                  value={other}
                  onChange={({ target }) => setOther(target.value)}
                >
                  <option value="">{text.choose}</option>
                  {others.map((language) => (
                    <option key={language} value={language}>
                      {titleOfLanguage(language)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="button"
                  aria-disabled={other === '' || undefined}
                  onClick={() => {
                    if (other) add(other)
                  }}
                >
                  {text.addOther}
                </button>
              </div>
            )}
          </>
        )
      }}
    </Menu>
  )
}
