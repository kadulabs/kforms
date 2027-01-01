import type { LetterTitle, ManagedLetter, WrittenLetter } from '@kaduforms/api'
import {
  type Answers,
  dayIn,
  emailIn,
  type Form,
  languageOfLetter,
  type Letter,
  lettersFor,
  translated,
  writeLetter,
} from '@kaduforms/core'
import { isIt, keysOf, type Which } from './changes.ts'
import { usualTimeZone } from './config.ts'
import type { Database } from './database.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { isRequest, stateAmong, statesIn, statesSaid, type StatesSaid } from './requests.ts'

// What a form writes with what each submission says: an authorization, a certificate. Nothing is kept: it is written each time, with
// the last version of its text.

/** The version that was answered had something for who sent it: it can be read with its link. In a query that has it. */
export const hasLetters = (definition = 'definition') =>
  `jsonb_path_exists(${definition}, '$.letters[*] ? (!exists (@.onlyTeam) || @.onlyTeam == false)')`

const titleIn = (letter: Letter, form: Form, answeredIn: string | null | undefined): string => {
  const inLanguage = translated(form, languageOfLetter(letter, form, answeredIn))
  return (inLanguage.letters?.find(({ id }) => id === letter.id) ?? letter).title
}

/** The ones that who has sent it can read now. */
export const lettersToRead = (
  form: Form,
  state: string | undefined,
  answeredIn?: string | null,
): LetterTitle[] =>
  lettersFor(form, state).flatMap((letter) =>
    letter.isReady && !letter.onlyTeam ? [{ id: letter.id, title: titleIn(letter, form, answeredIn) }] : [],
  )

/** All of them, for who sees the submissions. */
export const lettersOf = (form: Form, state: string | undefined, answeredIn?: string): ManagedLetter[] =>
  lettersFor(form, state).map((letter) => ({
    id: letter.id,
    title: titleIn(letter, form, answeredIn),
    ...(letter.onlyTeam ? { isOnlyForTeam: true } : !letter.isReady && { isDraft: true }),
  }))

interface Found {
  /** The last version: it is the one that has the letter. */
  latest: Form
  /** The one that was answered. */
  form: Form
  answers: Answers
  filled: Answers | null
  number: string
  submittedAt: Date
  language: string | null
  said: StatesSaid
  stateKind: string | null
  ownState: string | null
  since: Date | null
  name: string | null
  email: string | null
}
const found = `select latest.definition as latest, answered.definition as form, answers, team_answers as filled, submissions.number,
    submitted_at as "submittedAt", submissions.language, ${statesSaid} as said, submissions.state as "stateKind", own_state as "ownState",
    (select max(changed_at) from state_changes where submission_id = submissions.id) as since, people.name, people.email
  from submissions join forms on forms.id = form_id
    join form_versions as answered on answered.form_id = forms.id and answered.number = version
    join form_versions as latest on latest.form_id = forms.id and latest.number = published_version
    left join users as people on people.id = person_id`

/** For who has sent it. Nothing if it cannot read it now. */
export async function findOwnLetter(
  database: Database,
  which: Which,
  id: string,
  timeZone = usualTimeZone,
): Promise<WrittenLetter | undefined> {
  const canOpen = `trashed_at is null and stopped_at is null and (${isRequest} or ${hasLetters('answered.definition')})`
  const { rows } = await database.query<Found>(
    `${found} where ${isIt} and ($3::text is null or ${canOpen})`,
    keysOf(which),
  )
  const letter = rows[0] && write(rows[0], id, timeZone, true)
  return letter?.isDraft || letter?.isOnlyForTeam ? undefined : letter
}

/** For who sees the submissions of a form, also what its person still cannot read. */
export async function findLetter(
  database: Database,
  { formId, number, parts }: { formId: string; number: string; parts?: Parts },
  id: string,
  timeZone = usualTimeZone,
): Promise<WrittenLetter | undefined> {
  const { rows } = await database.query<Found>(
    `${found} where forms.id = $1 and submissions.number = $2 and ${isSeenWith('$3')}`,
    [formId, number, toParameter(parts)],
  )
  return rows[0] && write(rows[0], id, timeZone, false)
}

function write(
  {
    latest,
    form,
    answers,
    filled,
    number,
    submittedAt,
    language: answeredIn,
    said,
    stateKind,
    ownState,
    since,
    name,
    email,
  }: Found,
  id: string,
  timeZone: string,
  isForPerson: boolean,
): WrittenLetter | undefined {
  const state = latest.request ? stateAmong(statesIn(said), stateKind, ownState) : undefined
  const letter = lettersFor(latest, state?.id).find((each) => each.id === id)
  if (!letter) return undefined
  const language = languageOfLetter(letter, latest, answeredIn)
  const inLanguage = translated(latest, language)
  const { title, ...rest } = inLanguage.letters?.find((each) => each.id === id) ?? letter
  return {
    id,
    title,
    number,
    submittedAt: submittedAt.toISOString(),
    formTitle: inLanguage.title,
    language,
    ...(letter.onlyTeam ? { isOnlyForTeam: true } : !letter.isReady && { isDraft: true }),
    parts: writeLetter(
      { title, ...rest },
      {
        form: inLanguage,
        sent: { form: translated(form, language), answers },
        filled: filled ?? {},
        number,
        sentOn: dayIn(timeZone, submittedAt),
        state: state && stateAmong(statesIn(said, language), stateKind, ownState),
        since: dayIn(timeZone, since ?? submittedAt),
        name: name ?? undefined,
        email: email ?? emailIn(form, answers),
        // Who sees the submissions reads the same as its person, unless it is a draft: then, what has been filled in until now.
        isForPerson: isForPerson || (!letter.onlyTeam && letter.isReady),
      },
    ),
  }
}
