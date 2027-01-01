import {
  type Answers,
  type Form,
  type Letter,
  letterIn,
  type RequestState,
  statesOf,
  type ToWrite,
  translated,
} from '@kaduforms/core'
import { useEffect, useMemo, useState } from 'react'
import { useToday } from '../fill/use-today.ts'
import { LetterSheet } from '../letter/letter-sheet.tsx'
import { messages } from '../messages.ts'
import { useInstallation } from '../pages/parts.tsx'
import { wordLanguageIn } from '../words/choice.ts'
import { loadWords } from '../words/load.ts'
import { madeUp, madeUpByTeam } from './made-up.ts'
import { nameOfLetter } from './names.ts'

/** With what a letter is written. */
export type ReadData = Omit<ToWrite, 'isForPerson' | 'state'> & { state?: RequestState | undefined }

interface Props {
  letter: Letter
  language: string
  data: ReadData
  /** Without it, today. */
  submittedAt?: string | undefined
  isForPerson: boolean
  isReceived: boolean
}

/** A letter as it will be read, inside another page. The words of its language have to be there. */
export function AsRead({ letter, language, data, submittedAt, isForPerson, isReceived }: Props) {
  const { timeZone } = useInstallation()
  const today = useToday(timeZone)
  const { form, number, state } = data
  const written = letterIn(letter, language, {
    ...data,
    state: statesOf(translated(form, language)).find(({ id }) => id === state?.id) ?? state,
    isForPerson,
  })
  return (
    <LetterSheet
      isInside
      timeZone={timeZone}
      letter={{
        id: letter.id,
        number,
        submittedAt: submittedAt ?? `${today}T12:00:00Z`,
        language,
        ...(isReceived && { isReceived }),
        ...written,
        title: written.title.trim() || nameOfLetter(letter),
      }}
    />
  )
}

interface SampleProps {
  form: Form
  letter: Letter
  /** Something of somebody. Without it, it is made up. */
  answers?: Answers | undefined
}

/** What each person will read of a form that nobody answers, before there is such a form. */
export function LetterSample({ form, letter, answers }: SampleProps) {
  const today = useToday(useInstallation().timeZone)
  const language = useLanguageWithWords(form, form.language)
  const data = useMemo(() => dataOfNobody(form, today, answers), [form, today, answers])
  return language && <AsRead letter={letter} language={language} data={data} isForPerson isReceived />
}

/** Only if the form asks for it. If not, who writes it has to see what will be missing. */
const { person: name, email } = messages.edit.madeUp
export const somebody = { name, email }

export function dataOfNobody(form: Form, day: string, answers = madeUp(form, day)): ReadData {
  const sent = { form, answers }
  return {
    form,
    sent,
    filled: madeUpByTeam(form, sent, day),
    number: 'K7QM-2VXD',
    sentOn: day,
    since: day,
  }
}

/** The last one that was asked for and can already be read. Nothing until the first one. */
export function useLanguageWithWords(form: Form, language: string): string | undefined {
  const [ready, setReady] = useState<string>()
  const words = wordLanguageIn(form, language)
  useEffect(() => {
    let hasLeft = false
    void loadWords(words).then(() => {
      if (!hasLeft) setReady(language)
    })
    return () => {
      hasLeft = true
    }
  }, [words, language])
  return ready
}
