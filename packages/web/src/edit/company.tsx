import type { OtherEditor } from '@kaduforms/api'
import { type Block, findPart, type Form, languageName, type Page } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { RichText } from '../fill/rich-text.tsx'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useCompanyOfEditor, useField } from './company-context.ts'
import { useEditor } from './context.ts'
import { dataOf, isLetterText, passagesAt, withNames } from './datum-names.ts'
import { languageOf, letterOf, theLanguages, theLetters, theLook, theQuiz, theRequest } from './history.ts'
import { initialsOf, nameOf } from './names.ts'
import type { Undecided } from './saver.ts'
import { fieldOf } from './text-places.ts'

// Other people that are changing the same form. Each one has a colour while they are there, and always their letters or their
// name with it.

const text = messages.edit.together

const colourOf = ({ colour }: OtherEditor) => `who--${colour}`

export const Who = ({ person, isSmall }: { person: OtherEditor; isSmall?: boolean }) => (
  <span className={`who ${colourOf(person)}${isSmall ? ' who--small' : ''}`} aria-hidden="true">
    {initialsOf(person.name)}
  </span>
)

/** How many of them are seen without opening the list. */
const most = 3

/** In the bar. When it is opened, where each one is. To press one goes there. */
export function Here() {
  const { people } = useCompanyOfEditor()
  const { state, select, show } = useEditor()
  if (people.length === 0) return null
  return (
    <Menu
      className="here"
      summary={
        <>
          {people.slice(0, most).map((person) => (
            <Who key={person.id} person={person} />
          ))}
          {people.length > most && (
            <span className="who who--more" aria-hidden="true">
              +{people.length - most}
            </span>
          )}
          <span className="visually-hidden">{text.others(people.length)}</span>
        </>
      }
    >
      {(close) => (
        <>
          <p className="menu__note">{text.now}</p>
          <ul>
            {people.map((person) => {
              const where = person.isIdle ? undefined : whereIs(state.form, person.place)
              const content = (
                <>
                  <Who person={person} />
                  <strong>{person.name}</strong> <span>{where ?? text.idle}</span>
                </>
              )
              return (
                <li key={person.id}>
                  {where === undefined ? (
                    <p className="menu__item here__item">{content}</p>
                  ) : (
                    <button
                      type="button"
                      className="menu__item here__item"
                      onClick={() => {
                        close()
                        if (person.place === undefined) select(undefined)
                        else show(person.place)
                      }}
                    >
                      {content}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Menu>
  )
}

/** To say it after a name. */
function whereIs(form: Form, place: string | undefined): string {
  const language = languageOf(place)
  if (language) return text.where.language(languageName(language))
  if (place === undefined) return text.where.form
  if (place === theLook) return text.where.look
  if (place === theQuiz) return text.where.quiz
  if (place === theRequest) return text.where.request
  if (place === theLetters || letterOf(place)) return text.where.letters
  if (place === theLanguages) return text.where.languages
  const found = findPart(form, place)
  // It has just been added, and it is still not here.
  return found ? text.where[found.kind](nameOf(found)) : text.where.new
}

const areIn = (people: OtherEditor[], places: (string | undefined)[]) =>
  people.filter(({ place, isIdle }) => !isIdle && places.includes(place))

/** With the questions of a block. The blocks of a page have their own line. */
const placesIn = (part: Page | Block): string[] => [
  part.id,
  ...('questions' in part ? part.questions.map(({ id }) => id) : []),
]

/** On the left, in what block or page. The ones of a question are in its block. */
export function PeopleIn({ part }: { part: Page | Block | string | undefined }) {
  const { people } = useCompanyOfEditor()
  const here = areIn(people, typeof part === 'object' ? placesIn(part) : [part])
  if (here.length === 0) return null
  return (
    <span className="outline__people">
      {here.slice(0, most).map((person) => (
        <Who key={person.id} person={person} isSmall />
      ))}
      <span className="visually-hidden"> {text.isHere(here.map(({ name }) => name))}</span>
    </span>
  )
}

/** Who is in a question. */
export const usePeopleAt = (part: string) => areIn(useCompanyOfEditor().people, [part])

/** Around a question. Who does not see it has it in its name. */
export function There({ people }: { people: OtherEditor[] }) {
  const [first] = people
  if (!first) return null
  return (
    <div className={`there ${colourOf(first)}`} aria-hidden="true">
      <span className="there__name">{text.names(people.map(({ name }) => name))}</span>
    </div>
  )
}

/** On the right: that there is somebody else in the same thing. */
export function AlsoHere() {
  const { people } = useCompanyOfEditor()
  const { form, selected } = useEditor().state
  const here = areIn(people, [selected])
  const kind = selected === undefined ? 'place' : (findPart(form, selected)?.kind ?? 'place')
  return (
    <div role="status" className="also-here">
      {here.length > 0 && (
        <p className="prop__here">
          {here.slice(0, most).map((person) => (
            <Who key={person.id} person={person} isSmall />
          ))}
          <span>
            {text.alsoHere(
              here.map(({ name }) => name),
              kind,
            )}
          </span>
        </p>
      )}
    </div>
  )
}

/** What is around a field when somebody else is writing in it. */
export function useWriter(field: string) {
  const { writer } = useField(field)
  return {
    className: writer ? ` prop--theirs ${colourOf(writer)}` : '',
    note: writer && (
      <p className="prop__who">
        <Who person={writer} isSmall />
        <span className="prop__who-name">{text.isWriting(writer.name)}</span>
      </p>
    ),
  }
}

/** The label of a field, and beside it who else is writing there. */
export const PropertyTop = ({ note, children }: { note: ReactNode; children: ReactNode }) =>
  note ? (
    <div className="prop__top">
      {children}
      {note}
    </div>
  ) : (
    children
  )

/** Under the field of a text that somebody else has also changed: what they have written, and to choose one of the two. */
export function Clash({ field, className = '' }: { field: string; className?: string }) {
  const { undecided } = useField(field)
  return undecided && <Choice undecided={undecided} field={field} className={className} />
}

function Choice({ undecided, field, className }: { undecided: Undecided; field: string; className: string }) {
  const { decide } = useCompanyOfEditor()
  const { say, state } = useEditor()
  const { by, wasOffline, place } = undecided
  const { text: written = '', marks } = undecided.theirs
  const theirs = isLetterText(place)
    ? withNames({ text: written, marks }, dataOf(state.form), passagesAt(state.form, place))
    : undecided.theirs
  const choose = (whose: 'mine' | 'theirs') => {
    decide(undecided, whose)
    // The button is not there any more.
    document.getElementById(field)?.focus()
    say(text.clash.decided[whose])
  }
  return (
    <div className={`clash ${className}`} role="group" aria-label={text.clash.label}>
      <p className="clash__what">
        <Icon name="clash" />
        <span>
          <strong>{text.clash.title(by, wasOffline)}</strong> {text.clash.above}{' '}
          {theirs.text ? text.clash.below(by !== undefined) : text.clash.isBlank(by !== undefined)}
        </span>
      </p>
      {theirs.text && (
        <blockquote className="clash__text">
          <RichText text={theirs.text} marks={theirs.marks} />
        </blockquote>
      )}
      <div className="clash__actions">
        <button type="button" className="button" onClick={() => choose('theirs')}>
          {text.clash.takeTheirs(by !== undefined)}
        </button>
        <button type="button" className="button" onClick={() => choose('mine')}>
          {text.clash.takeMine(by !== undefined)}
        </button>
      </div>
      <p className="prop__help">{text.clash.help(by !== undefined)}</p>
    </div>
  )
}

/** That there is something to decide in what is there. */
export function ClashIn({ part }: { part: Page | Block | string | undefined }) {
  const { undecided } = useCompanyOfEditor()
  const inside = typeof part === 'object' ? placesIn(part) : [part]
  const total = undecided.filter(({ place }) => inside.includes(fieldOf(place).part)).length
  if (total === 0) return null
  const name = text.undecided(total)
  return (
    <span className="outline__mark outline__mark--clash" title={name}>
      <Icon name="clash" />
      <span className="visually-hidden">{name}</span>
    </span>
  )
}
