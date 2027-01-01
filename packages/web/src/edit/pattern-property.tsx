import {
  longestPatternText,
  mostPatternTexts,
  type Pattern,
  type PatternRule,
  type Question,
} from '@kaduforms/core'
import { useRef } from 'react'
import { messages } from '../messages.ts'
import { SelectProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { TextList } from './text-list.tsx'

const text = messages.edit.properties.question.pattern

interface Props {
  question: Extract<Question, { type: 'text' | 'email' }>
  onChange: (pattern: Pattern | undefined, field?: string) => void
}

const rules = { text: ['digits', 'starts', 'ends', 'has', 'lacks'], email: ['ends'] } as const

/** What a text has to be like, and with what it begins or ends. */
export function PatternProperty({ question: { type, pattern }, onChange }: Props) {
  /** To have them again if somebody only wanted to see another one. */
  const last = useRef(pattern?.texts)
  const rule = pattern?.rule
  const words = text.of[type]
  const choose = (next: PatternRule | '') => {
    if (pattern?.texts) last.current = pattern.texts
    if (next === '') return onChange(undefined)
    onChange(next === 'digits' ? { rule: next } : { rule: next, texts: last.current ?? [''] })
  }
  return (
    <>
      <SelectProperty
        id="pattern"
        label={text.title}
        help={rule === 'digits' ? text.digitsHelp : undefined}
        value={rule ?? ''}
        onChange={(value) => choose(value as PatternRule | '')}
      >
        <option value="">{words.any}</option>
        {rules[type].map((each) => (
          <option key={each} value={each}>
            {text.rules[each]}
          </option>
        ))}
      </SelectProperty>
      {rule && rule !== 'digits' && (
        <TextList
          title={text.titles[rule]}
          help={rule === 'lacks' ? text.lacksHelp : words.help}
          names={text.texts}
          fieldOf={ids.patternText}
          texts={pattern.texts ?? []}
          longest={longestPatternText}
          most={mostPatternTexts}
          onChange={(texts, field) => onChange({ rule, texts }, field)}
        />
      )}
    </>
  )
}
