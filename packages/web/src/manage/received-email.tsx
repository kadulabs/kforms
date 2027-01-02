import type { LostFile, SubmissionEmail } from '@kaduforms/api'
import type { Answers } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { FileList } from '../pages/answer-parts.tsx'
import { Icon } from '../pages/parts.tsx'

const text = messages.byEmail.received

interface Props {
  email: SubmissionEmail
  answers: Answers
  /** Where its files are. */
  filesAt: string
  /** What else can be done with it. */
  children?: ReactNode
}

/** The email with which a submission began, as it was written. What has gone to a question is read there. */
export function ReceivedEmail({ email, answers, filesAt, children }: Props) {
  const { subject, text: written, original, lost } = email
  const files = email.files.filter(({ id }) => !isInAnswers(id, answers))
  return (
    <section className="block email" aria-labelledby="email">
      <div className="block__bar">
        <h3 className="block__title" id="email">
          {text.title}
        </h3>
        {original && (
          <a className="link-button email__original" href={`${filesAt}/${original}`} download>
            {text.original}
          </a>
        )}
      </div>
      <div className="email__body">
        <details className="fold" open={!isAnswered(written, answers)}>
          <summary>
            <strong>{subject || text.noSubject}</strong>
            <Icon name="menu" />
          </summary>
          <p className="notes__text">{written || text.noText}</p>
        </details>
        {files.length > 0 && <FileList files={files} at={filesAt} />}
        <Lost files={lost} isInOriginal={Boolean(original)} />
        {children}
      </div>
    </section>
  )
}

/** What came with it and is not with the other files. Who reads it has to know, because it can ask for it again. */
export const Lost = ({ files, isInOriginal = false }: { files: LostFile[]; isInOriginal?: boolean }) =>
  files.length > 0 && (
    <ul className="email__lost">
      {files.map(({ name, why }, index) => (
        // oxlint-disable-next-line react/no-array-index-key -- There can be two with the same name, and they never change.
        <li key={index}>
          <Icon name="alert" />
          <span>{`${text.lost[why](name)}${isInOriginal && inOriginal.has(why) ? `: ${text.inOriginal}` : ''}.`}</span>
        </li>
      ))}
    </ul>
  )

/** The email itself is kept as it came, unless it has a virus. */
const inOriginal = new Set<LostFile['why']>(['program', 'too-heavy'])

const isInAnswers = (id: string, answers: Answers) =>
  Object.values(answers).some(
    (answer) =>
      Array.isArray(answer) && answer.some((one) => typeof one === 'object' && 'id' in one && one.id === id),
  )

/** What is new in it is already one of the answers. */
const isAnswered = (written: string, answers: Answers) =>
  Object.values(answers).some(
    (answer) => typeof answer === 'string' && answer.length > 1 && written.startsWith(answer),
  )
