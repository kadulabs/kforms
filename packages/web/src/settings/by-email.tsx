import type { ByEmail as Settings, ByEmailChange } from '@kaduforms/api'
import { type EmailPart, emailParts } from '@kaduforms/core'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { changeByEmail } from '../api.ts'
import { CheckProperty, SelectProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { useInstallation } from '../pages/parts.tsx'
import type { OpenedSettings } from '../routes.tsx'
import { AddressField } from '../share/copy.tsx'
import { Group, useInTurn } from './group.tsx'

const text = messages.byEmail.settings

/** Whether what is sent by email is also a request, and to which question each part of it goes. */
export function ByEmail() {
  const { slug } = useManagedForm()
  const { takesEmail } = useInstallation()
  const { byEmail } = useLoaderData<OpenedSettings>()
  const { revalidate } = useRevalidator()
  const { status, set } = useInTurn(async (change: ByEmailChange) => {
    try {
      await changeByEmail(slug, change)
      await revalidate()
      return 'saved'
    } catch {
      return 'failed'
    }
  })
  if (!takesEmail) return null
  const isOn = byEmail?.isOn ?? false
  return (
    <Group id="by-email" title={text.title} status={status}>
      <CheckProperty
        label={text.takes}
        help={text.help}
        whyNot={byEmail ? undefined : text.notPublished}
        isChecked={isOn}
        onChange={(isChecked) => void set({ isOn: isChecked })}
      />
      {byEmail && isOn && (
        <div className="props__own">
          <Address slug={slug} address={byEmail.address} />
          <p className="prop__help">{text.always}</p>
          <Answers byEmail={byEmail} onChange={(answers) => void set({ isOn, answers })} />
        </div>
      )}
    </Group>
  )
}

const Address = ({ slug, address }: { slug: string; address: string | undefined }) =>
  address ? (
    <AddressField label={text.address} value={address} done={messages.share.copiedAddress} />
  ) : (
    <p className="notice notice--problem">
      {text.tooLong} <Link to={`/manage/${slug}/share`}>{messages.share.address.create}</Link>
    </p>
  )

interface AnswersProps {
  byEmail: Settings
  onChange: (answers: Settings['answers']) => void
}

function Answers({ byEmail: { answers, questions }, onChange }: AnswersProps) {
  const choose = (part: EmailPart, question: string) => {
    // To each question only goes one thing: the last one that is chosen.
    const others = Object.entries(answers).filter(([other, id]) => other !== part && id !== question)
    onChange({ ...Object.fromEntries(others), ...(question && { [part]: question }) })
  }
  const offered = emailParts.filter((part) => questions[part].length > 0)
  return (
    <fieldset className="choices by-email__parts">
      <legend className="question__label">{text.answers}</legend>
      <p className="prop__help">{offered.length > 0 ? text.answersHelp : text.noQuestions}</p>
      {offered.map((part) => (
        <SelectProperty
          key={part}
          id={`by-email-${part}`}
          label={text.parts[part]}
          value={answers[part] ?? ''}
          onChange={(question) => choose(part, question)}
        >
          <option value="">{text.onlyInEmail}</option>
          {questions[part].map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </SelectProperty>
      ))}
    </fieldset>
  )
}
