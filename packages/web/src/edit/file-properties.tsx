import {
  type FileKind,
  fileKinds,
  formatNumber,
  kindsOf,
  largestFileOf,
  largestSize,
  mostFiles,
  mostFilesOf,
} from '@kaduforms/core'
import type { FileQuestion } from '../fill/uploads.ts'
import { messages } from '../messages.ts'
import { useInstallation } from '../pages/parts.tsx'
import { CheckProperty, SelectProperty } from './fields.tsx'

const text = messages.edit.properties.question.file

/** In megabytes, to choose one of them. */
const sizes = [1, 2, 5, 10, 25, 50, 100]

interface Props {
  question: FileQuestion
  onChange: (changes: Partial<Pick<FileQuestion, 'maxFiles' | 'maxSize' | 'kinds'>>) => void
}

export function FileProperties({ question, onChange }: Props) {
  const { files } = useInstallation()
  const limit = files?.limit ?? largestSize
  const kinds = kindsOf(question) ?? []
  const size = largestFileOf(question, limit)
  const offered = [...new Set([...sizes.filter((each) => each < limit), limit, size])].toSorted(
    (a, b) => a - b,
  )
  // Without any of them, it is all of them.
  const toggle = (kind: FileKind, isChecked: boolean) =>
    onChange({ kinds: fileKinds.filter((each) => (each === kind ? isChecked : kinds.includes(each))) })
  return (
    <>
      {!files && <p className="notice notice--problem">{text.notHere}</p>}
      <SelectProperty
        id="max-files"
        className="prop--short"
        label={text.most}
        value={`${mostFilesOf(question)}`}
        onChange={(value) => onChange({ maxFiles: Number(value) })}
      >
        {Array.from({ length: mostFiles }, (_, index) => (
          <option key={index + 1}>{index + 1}</option>
        ))}
      </SelectProperty>
      <fieldset className="prop">
        <legend className="question__label">{text.kinds}</legend>
        <div className="options">
          {fileKinds.map((kind) => (
            <CheckProperty
              key={kind}
              label={text.names[kind].name}
              help={text.names[kind].detail}
              isChecked={kinds.includes(kind)}
              onChange={(isChecked) => toggle(kind, isChecked)}
            />
          ))}
          <CheckProperty
            label={text.any}
            help={text.anyDetail}
            isChecked={kinds.length === 0}
            onChange={(isChecked) => onChange({ kinds: isChecked ? [] : ['pdf'] })}
          />
        </div>
      </fieldset>
      <SelectProperty
        id="max-size"
        className="prop--short"
        label={text.size}
        help={text.sizeHelp(limit)}
        value={`${size}`}
        onChange={(value) => onChange({ maxSize: Number(value) })}
      >
        {offered.map((each) => (
          <option key={each} value={each}>
            {formatNumber(each)} MB
          </option>
        ))}
      </SelectProperty>
    </>
  )
}
