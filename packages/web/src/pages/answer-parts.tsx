import { formatSize, type Mark, type Question, type SentFile } from '@kforms/core'
import { iconOf } from '../fill/files.tsx'
import { RichText } from '../fill/rich-text.tsx'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from './parts.tsx'

/** Here the text is as any other one, but a formula is not understood if it is not seen. */
export const OnlyFormulas = ({ text, marks }: { text: string; marks: Mark[] | undefined }) => (
  <RichText text={text} marks={marks?.flatMap(({ from, to, math }) => (math ? [{ from, to, math }] : []))} />
)

/** What is written with one of its options. */
export const optionThatSays = (question: Question, line: string) =>
  'options' in question && question.type !== 'matrix'
    ? question.options.find(({ label }) => label === line)
    : undefined

interface FileListProps {
  files: SentFile[]
  /** Where they are, if they can be downloaded. */
  at: string | undefined
  /** The ones that are still on their way. */
  pending?: ReadonlySet<string> | undefined
}

/** They are downloaded, and never opened here: nobody knows what they have inside. */
export function FileList({ files, at, pending }: FileListProps) {
  const { download, fill, language, quoted } = useWords()
  return (
    <ul className="answer__files">
      {files.map(({ id, name, size }) => (
        <li key={id} className="answer__file">
          <Icon name={iconOf(name)} />
          <span className="answer__name">
            <span>{name}</span>{' '}
            <span className="answer__size">
              {pending?.has(id) ? fill.files.sendingName : formatSize(size, language)}
            </span>
          </span>
          {at && (
            <a href={`${at}/${id}`} download>
              <Icon name="download" />
              {download}
              <span className="visually-hidden"> {quoted(name)}</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}
