import type { ManagedSubmission } from '@kaduforms/api'
import {
  dayIn,
  type Form,
  formatLongDay,
  languageOfLetter,
  type Letter,
  letterIn,
  lettersFor,
  type RequestState,
  stateName,
  statesOf,
  type ToWrite,
  translated,
} from '@kaduforms/core'
import { useEffect, useMemo, useState } from 'react'
import { getArrived, getArrivedOne } from '../api.ts'
import { useToday } from '../fill/use-today.ts'
import { LetterSheet } from '../letter/letter-sheet.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { knowsWho } from '../manage/knows-who.ts'
import { messages } from '../messages.ts'
import { useInstallation } from '../pages/parts.tsx'
import { wordLanguageIn } from '../words/choice.ts'
import { loadWords } from '../words/load.ts'
import { useEditor } from './context.ts'
import { SelectProperty } from './fields.tsx'
import { titleOfLanguage } from './language-names.ts'
import { madeUp, madeUpByTeam } from './made-up.ts'
import { nameOfLetter, nameOfState } from './names.ts'

const text = messages.edit.letters.preview

/** How many of the last ones are offered: it is to see how it reads, and not to look for one of them. */
const mostOffered = 5

/** One of them as it will be read, with what is written now. With data of nobody, or with the ones of something that has arrived. */
export function LetterPreview({ letter }: { letter: Letter }) {
  const { form } = useEditor().state
  const managed = useManagedForm()
  const { slug, isDelivered } = managed
  const { timeZone } = useInstallation()
  const today = useToday(timeZone)
  const arrived = useArrived(slug)
  const [number, setNumber] = useState('')
  const one = useArrivedOne(slug, number)
  const [stateId, setState] = useState<string>()
  const [language, setLanguage] = useState<string>()

  const isNamed = knowsWho(managed)
  const states = statesToRead(form, letter)
  const state =
    states.find(({ id }) => id === stateId) ?? states.find(({ phase }) => phase === 'accepted') ?? states[0]
  const nobody = useMemo(() => dataOfNobody(form, today), [form, today])
  const data = one ? dataOfOne(form, one, timeZone) : { ...nobody, state, ...(isNamed && somebody) }
  const languages = [form.language, ...Object.keys(form.translations ?? {})].filter(
    (each) => languageOfLetter(letter, form, each) === each,
  )
  const chosen = languages.find((each) => each === language) ?? languageOfLetter(letter, form, one?.language)
  const isReady = lettersFor(form, data.state?.id).find(({ id }) => id === letter.id)?.isReady
  // While its words arrive, it is read in the one of before.
  const inWhich = useLanguageWithWords(form, chosen)
  const written =
    inWhich &&
    letterIn(letter, inWhich, {
      ...data,
      state: statesOf(translated(form, inWhich)).find(({ id }) => id === data.state?.id) ?? data.state,
      isForPerson: !letter.onlyTeam && isReady === true,
    })
  return (
    <>
      <div className="letter-data">
        {arrived.length > 0 && (
          <SelectProperty id="letter-data" label={text.data} value={number} onChange={setNumber}>
            <option value="">{text.madeUp}</option>
            <optgroup label={text.received}>
              {arrived.map((each) => (
                <option key={each.number} value={each.number}>
                  {formatLongDay(dayIn(timeZone, new Date(each.submittedAt)))} · {each.number}
                </option>
              ))}
            </optgroup>
          </SelectProperty>
        )}
        {!one && states.length > 1 && (
          <SelectProperty id="letter-state" label={text.state} value={state?.id ?? ''} onChange={setState}>
            {states.map((each) => (
              <option key={each.id} value={each.id}>
                {nameOfState(form, each)}
              </option>
            ))}
          </SelectProperty>
        )}
        {languages.length > 1 && (
          <SelectProperty id="letter-language" label={text.language} value={chosen} onChange={setLanguage}>
            {languages.map((each) => (
              <option key={each} value={each}>
                {titleOfLanguage(each)}
              </option>
            ))}
          </SelectProperty>
        )}
      </div>
      {one && data.state && !letter.onlyTeam && !isReady && (
        <p className="prop__help">{text.notYet(stateName(data.state))}</p>
      )}
      {written && (
        <LetterSheet
          isInside
          timeZone={timeZone}
          letter={{
            id: letter.id,
            number: data.number,
            submittedAt: one?.submittedAt ?? `${today}T12:00:00Z`,
            language: inWhich,
            ...(isDelivered && { isReceived: true }),
            ...written,
            title: written.title.trim() || nameOfLetter(letter),
          }}
        />
      )}
    </>
  )
}

/** The ones in which it can be read. Without a request, none. */
const statesToRead = (form: Form, { onlyTeam, forStates = [] }: Letter): RequestState[] => {
  const all = statesOf(form)
  const chosen = onlyTeam ? [] : all.filter(({ id }) => forStates.includes(id))
  return chosen.length > 0 ? chosen : all
}

type Data = Omit<ToWrite, 'isForPerson' | 'state'> & { state?: RequestState | undefined }

/** Only if the form asks for it. If not, who writes it has to see what will be missing. */
const { person: name, email } = messages.edit.madeUp
const somebody = { name, email }

function dataOfNobody(form: Form, day: string): Data {
  const sent = { form, answers: madeUp(form, day) }
  return {
    form,
    sent,
    filled: madeUpByTeam(form, sent, day),
    number: 'K7QM-2VXD',
    sentOn: day,
    since: day,
  }
}

function dataOfOne(
  form: Form,
  { number, submittedAt, form: answered, answers, team, request, person }: ManagedSubmission,
  timeZone: string,
): Data {
  const since = request?.changes.at(-1)?.at ?? submittedAt
  return {
    form,
    sent: { form: answered as Form, answers },
    filled: (team?.answers ?? {}) as ToWrite['filled'],
    number,
    sentOn: dayIn(timeZone, new Date(submittedAt)),
    state: form.request ? request?.state : undefined,
    since: dayIn(timeZone, new Date(since)),
    ...person,
  }
}

/** The last one that was asked for and can already be read. Nothing until the first one. */
function useLanguageWithWords(form: Form, language: string): string | undefined {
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

type Arrived = Pick<ManagedSubmission, 'number' | 'submittedAt'>
/** None while they are not known. If they cannot be, there are always the data of nobody. */
function useArrived(slug: string): Arrived[] {
  const [arrived, setArrived] = useState<Arrived[]>([])
  useEffect(() => {
    const leaving = new AbortController()
    getArrived(slug, leaving.signal).then(
      ({ submissions }) => setArrived(submissions.slice(0, mostOffered)),
      () => undefined,
    )
    return () => leaving.abort()
  }, [slug])
  return arrived
}

/** The one that is chosen. While it arrives, what was seen before stays. */
function useArrivedOne(slug: string, number: string): ManagedSubmission | undefined {
  const [one, setOne] = useState<ManagedSubmission>()
  useEffect(() => {
    if (!number) return
    const leaving = new AbortController()
    getArrivedOne(slug, number, leaving.signal).then(setOne, () => undefined)
    return () => leaving.abort()
  }, [slug, number])
  return number ? one : undefined
}
