import { directionOf, languageName } from '@kforms/core'
import { described, Property } from '../edit/fields.tsx'
import { byName } from '../edit/language-names.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { useWhenWritten } from './group.tsx'

interface Props {
  id: string
  label: string
  help: string
  value: string | undefined
  /** The same in other languages, by their code. */
  inLanguages: Record<string, string>
  onChange: (value: string) => Promise<unknown>
  /** Only with the ones that change. */
  onTranslate: (inLanguages: Record<string, string>) => Promise<unknown>
}

/** What the owner of a form says to who answers it, in one or several lines. And in each one of the languages of the form. */
export function MessageProperty({ id, label, help, value, inLanguages, onChange, onTranslate }: Props) {
  const { languages: [original = 'es', ...others] = [] } = useManagedForm()
  return (
    <div className="message-property">
      <Property id={id} label={label} help={help}>
        <Message id={id} help={help} language={original} value={value} onChange={onChange} />
      </Property>
      {/* Without anything to translate they are only in the way. */}
      {value !== undefined &&
        others.toSorted(byName).map((language) => {
          const own = `${id}-${language}`
          return (
            <Property
              key={language}
              id={own}
              className="prop--language"
              label={messages.settings.inLanguage(languageName(language))}
              // There are two messages, each one with its languages.
              hiddenLabel={label}
            >
              <Message
                id={own}
                language={language}
                value={inLanguages[language]}
                placeholder={messages.edit.languages.notTranslated}
                onChange={(message) => onTranslate({ [language]: message })}
              />
            </Property>
          )
        })}
    </div>
  )
}

interface MessageProps {
  id: string
  help?: string
  language: string
  value: string | undefined
  placeholder?: string
  onChange: (value: string) => Promise<unknown>
}

function Message({ id, help, language, value, placeholder, onChange }: MessageProps) {
  const { write, keep } = useWhenWritten(onChange)
  return (
    <textarea
      {...described({ id, help })}
      className="input"
      lang={language}
      dir={directionOf(language)}
      rows={1}
      maxLength={1000}
      placeholder={placeholder}
      defaultValue={value}
      onChange={({ target }) => write(target.value)}
      onBlur={keep}
    />
  )
}
