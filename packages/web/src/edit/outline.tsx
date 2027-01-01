import { type Block, findPart, type Page, progressOf, scoredIn, totalOf } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { conditionOf, conditionText, routesOf } from './branches.ts'
import { ClashIn, PeopleIn } from './company.tsx'
import { useEditor } from './context.ts'
import {
  pageOf,
  placeOfLanguage,
  placeOfLetter,
  theLanguages,
  theLetters,
  theLook,
  theQuiz,
  theRequest,
} from './history.ts'
import { ids } from './ids.ts'
import { ItemBar } from './item-bar.tsx'
import { missingIn } from './key.ts'
import { titleOfLanguage, translatedTo } from './language-names.ts'
import { nameOf, nameOfLetter, nameOfPage, untitled } from './names.ts'

const text = messages.edit

/** What is of the whole form, and not of a page. */
const ofForm = [
  { part: undefined, icon: 'form', name: text.formData },
  { part: theLook, icon: 'look', name: text.look.title },
  { part: theQuiz, icon: 'quiz', name: text.quiz.title },
  { part: theRequest, icon: 'request', name: text.request.title },
  { part: theLetters, icon: 'sheet', name: text.letters.title },
  { part: theLanguages, icon: 'languages', name: text.languages.title },
] as const

/** On the left: the data of the form, its pages, and inside them their blocks. */
export function Outline() {
  const { state, select, addPage, addTeam } = useEditor()
  const { form, selected } = state
  const seen = pageOf(state).id
  const barOf = (id: string) => id === selected && <ItemBar found={findPart(form, id)!} isInOutline />
  return (
    <nav className="editor__pages" aria-label={text.parts}>
      <ul className="outline">
        <li className="outline__form">
          <ul>
            {ofForm.map(({ part, icon, name }) => (
              <li key={icon}>
                <button
                  type="button"
                  className="outline__item"
                  aria-current={selected === part ? 'true' : undefined}
                  onClick={() => select(part)}
                >
                  <Icon name={icon} />
                  <span className="outline__name">{name}</span>
                  <ClashIn part={part} />
                  <PeopleIn part={part} />
                  {part === theQuiz && form.quiz && (
                    <span className="outline__count">{text.quiz.ofPoints(totalOf(scoredIn(form)))}</span>
                  )}
                  {part === theRequest && form.request && (
                    <span className="outline__count">{text.request.isOne}</span>
                  )}
                </button>
                {part === theLetters && <Letters />}
                {part === theLanguages && <Languages />}
              </li>
            ))}
          </ul>
        </li>
        {form.pages.map((page, index) => (
          <li key={page.id} className="outline__page">
            <button
              type="button"
              className="outline__item"
              id={ids.outline(page.id)}
              aria-current={page.id === selected ? 'true' : page.id === seen ? 'page' : undefined}
              onClick={() => select(page.id)}
            >
              <span className="outline__number">{index + 1}</span>
              <span className={`outline__name ${untitled(page.title)}`}>{nameOfPage(page)}</span>
              <Marks part={page} />
              <ClashIn part={page} />
              <PeopleIn part={page} />
            </button>
            {barOf(page.id)}
            <BlocksOf page={page} />
          </li>
        ))}
      </ul>
      <button type="button" className="outline__add" onClick={addPage}>
        <Icon name="plus" />
        {text.addPage}
      </button>
      {form.team ? (
        <ul className="outline outline--team">
          <li className="outline__page">
            <button
              type="button"
              className="outline__item"
              id={ids.outline(form.team.id)}
              aria-current={form.team.id === selected ? 'true' : form.team.id === seen ? 'page' : undefined}
              onClick={() => select(form.team!.id)}
            >
              <Icon name="group" />
              <span className="outline__name">{nameOf({ kind: 'team', part: form.team })}</span>
              <Marks part={form.team} />
              <ClashIn part={form.team} />
              <PeopleIn part={form.team} />
            </button>
            {barOf(form.team.id)}
            <BlocksOf page={form.team} />
          </li>
        </ul>
      ) : (
        <button type="button" className="outline__add outline__add--team" onClick={addTeam}>
          <Icon name="plus" />
          {text.team.add}
        </button>
      )}
    </nav>
  )
}

function BlocksOf({ page }: { page: Page }) {
  const { state, select } = useEditor()
  const { form, selected } = state
  return (
    <ul>
      {page.blocks.map((block) => (
        <li key={block.id}>
          <button
            type="button"
            className="outline__item outline__item--block"
            id={ids.outline(block.id)}
            aria-current={block.id === selected ? 'true' : undefined}
            onClick={() => select(block.id)}
          >
            <span className={`outline__name ${untitled(block.title)}`}>
              {nameOf({ kind: 'block', part: block })}
            </span>
            <Marks part={block} />
            <ClashIn part={block} />
            <PeopleIn part={block} />
            <span className="outline__count">
              {block.questions.length}
              <span className="visually-hidden"> {text.questions(block.questions.length)}</span>
            </span>
          </button>
          {block.id === selected && <ItemBar found={findPart(form, block.id)!} isInOutline />}
        </li>
      ))}
    </ul>
  )
}

/** What is written with each submission. */
function Letters() {
  const { state, select } = useEditor()
  const { letters = [] } = state.form
  if (letters.length === 0) return null
  return (
    <ul>
      {letters.map((letter) => {
        const place = placeOfLetter(letter.id)
        return (
          <li key={letter.id}>
            <button
              type="button"
              className="outline__item outline__item--block"
              aria-current={state.selected === place ? 'true' : undefined}
              onClick={() => select(place)}
            >
              <span className={`outline__name ${untitled(letter.title)}`}>{nameOfLetter(letter)}</span>
              <ClashIn part={place} />
              <PeopleIn part={place} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Each one with what there is still to do in it. */
function Languages() {
  const { state, select } = useEditor()
  const { form, selected } = state
  const languages = translatedTo(form)
  if (languages.length === 0) return null
  return (
    <ul>
      {languages.map((language) => {
        const { missing, old } = progressOf(form, language)
        const pending = missing + old
        const place = placeOfLanguage(language)
        return (
          <li key={language}>
            <button
              type="button"
              className="outline__item outline__item--block"
              aria-current={selected === place ? 'true' : undefined}
              onClick={() => select(place)}
            >
              <span className="outline__name">{titleOfLanguage(language)}</span>
              <ClashIn part={place} />
              <PeopleIn part={place} />
              <span className="outline__count">
                {pending > 0 ? pending : <Icon name="check" />}
                <span className="visually-hidden">
                  {' '}
                  {pending > 0 ? text.languages.pending(pending) : text.languages.upToDate}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** That it is not always there, or that it goes to another page. If something is wrong, only that. */
function Marks({ part }: { part: Page | Block }) {
  const { state, problems } = useEditor()
  const { form } = state
  const inside = 'questions' in part ? part.questions : []
  const problem = [part, ...inside].map(({ id }) => problems.get(id)).find(Boolean)
  if (problem) return <Mark icon="alert" kind="wrong" name={problem.what} />
  const condition = part.showIf && conditionOf(form, part.showIf)
  const routes = 'blocks' in part && routesOf(form, part)
  // What the unit fills in has no points.
  const isOfTeam = form.team?.blocks.some((block) => block === part)
  const missing = form.quiz && !isOfTeam && inside.map(missingIn).find(Boolean)
  const { endDiffers, endGoes } = text.branches
  return (
    <>
      {condition && <Mark icon="when" name={conditionText(condition)} />}
      {routes && <Mark icon="jump" name={routes.decider ? endDiffers : `${endGoes} ${routes.otherwise}`} />}
      {missing && <Mark icon="alert" kind="todo" name={missing} />}
    </>
  )
}

const Mark = ({ icon, kind, name }: { icon: IconName; kind?: 'wrong' | 'todo'; name: string }) => (
  <span className={`outline__mark${kind ? ` outline__mark--${kind}` : ''}`} title={name}>
    <Icon name={icon} />
    <span className="visually-hidden">{name}</span>
  </span>
)
