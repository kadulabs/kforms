import { type Block, findPart, type Page } from '@kforms/core'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { conditionOf, routesOf } from './branches.ts'
import { useEditor } from './context.ts'
import { pageOf, theLook } from './history.ts'
import { ids } from './ids.ts'
import { ItemBar } from './item-bar.tsx'
import { nameOf, nameOfPage, untitled } from './names.ts'

const text = messages.edit

/** What is of the whole form, and not of a page. */
const ofForm = [
  { part: undefined, icon: 'form', name: text.formData },
  { part: theLook, icon: 'look', name: text.look.title },
] as const

/** On the left: the data of the form, its pages, and inside them their blocks. */
export function Outline() {
  const { state, select, addPage } = useEditor()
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
                </button>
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
            </button>
            {barOf(page.id)}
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
                    <span className="outline__count">
                      {block.questions.length}
                      <span className="visually-hidden"> {text.questions(block.questions.length)}</span>
                    </span>
                  </button>
                  {barOf(block.id)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <button type="button" className="outline__add" onClick={addPage}>
        <Icon name="plus" />
        {text.addPage}
      </button>
    </nav>
  )
}

/** That it is not always there, or that it goes to another page. If something is wrong, only that. */
function Marks({ part }: { part: Page | Block }) {
  const { state, problems } = useEditor()
  const { form } = state
  const inside = 'questions' in part ? part.questions : []
  const problem = [part, ...inside].map(({ id }) => problems.get(id)).find(Boolean)
  if (problem) return <Mark icon="alert" name={problem.what} />
  const condition = part.showIf && conditionOf(form, part.showIf)
  const routes = 'blocks' in part && routesOf(form, part)
  const { onlyIf, endDiffers, endGoes } = text.branches
  return (
    <>
      {condition && (
        <Mark icon="when" name={`${onlyIf} ${condition.question} ${condition.verb} ${condition.answers}`} />
      )}
      {routes && <Mark icon="jump" name={routes.decider ? endDiffers : `${endGoes} ${routes.otherwise}`} />}
    </>
  )
}

const Mark = ({ icon, name }: { icon: IconName; name: string }) => (
  <span className={`outline__mark${icon === 'alert' ? ' outline__mark--wrong' : ''}`} title={name}>
    <Icon name={icon} />
    <span className="visually-hidden">{name}</span>
  </span>
)
