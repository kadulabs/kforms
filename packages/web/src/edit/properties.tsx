import {
  type Block,
  canScore,
  findPart,
  type Form,
  type FormChanges,
  type Found,
  isCalculated,
  isSlug,
  type Notice,
  notices,
  type Page,
  type Question,
  slugFrom,
  statesToPut,
} from '@kaduforms/core'
import { type ReactNode, useRef, useState } from 'react'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { AlsoHere } from './company.tsx'
import { useEditor } from './context.ts'
import { ConditionProperty } from './condition.tsx'
import { CheckProperty, FinishedProperty, OptionText, SelectProperty, TextProperty } from './fields.tsx'
import { languageOf, theLanguages, theLook, theQuiz, theRequest } from './history.ts'
import { ids } from './ids.ts'
import { SaidProperty } from './key-properties.tsx'
import { hasLimits } from './limits.ts'
import { titleOfLanguage } from './language-names.ts'
import { LanguageProperties, LanguagesProperties } from './language-properties.tsx'
import { LookProperties } from './look-properties.tsx'
import { MediaProperties } from './media-properties.tsx'
import { kindOfQuestion, nameOf, nameOfPage, nameOfState, placeName, statesFor } from './names.ts'
import { OwnProperties } from './question-properties.tsx'
import { QuizProperties } from './quiz-properties.tsx'
import { RequestProperties } from './request-properties.tsx'
import { RichProperty, withMarks } from './rich-property.tsx'
import { EndProperty, OutcomesProperty } from './routes.tsx'

const text = messages.edit.properties
const types = messages.edit.types

/** It returns what is wrong, if it could not be. */
export type ChangeAddress = (slug: string) => Promise<string | undefined>

/** On the right: how is what is selected. */
export function Properties({ onChangeAddress }: { onChangeAddress: ChangeAddress }) {
  const { state } = useEditor()
  const { form, selected } = state
  const found = selected === undefined ? undefined : findPart(form, selected)
  const language = languageOf(selected)
  const { icon, title } = found ? headingOfPart(found) : headingOfPlace(selected)
  return (
    // Another one for each thing, that starts at the top: what is half written in a field is not of the next thing.
    <section
      key={selected ?? ''}
      className="editor__props"
      id={ids.properties}
      aria-labelledby="properties-title"
      tabIndex={-1}
    >
      <h2 className="props__title" id="properties-title">
        <Icon name={icon} />
        {title}
      </h2>
      <div className="props">
        <AlsoHere />
        {found ? (
          <PartProperties found={found} />
        ) : selected === theLook ? (
          <LookProperties />
        ) : selected === theQuiz ? (
          <QuizProperties />
        ) : selected === theRequest ? (
          <RequestProperties />
        ) : selected === theLanguages ? (
          <LanguagesProperties />
        ) : language ? (
          <LanguageProperties language={language} />
        ) : (
          <FormProperties form={form} onChangeAddress={onChangeAddress} />
        )}
        <button
          type="button"
          className="jump"
          onClick={() => document.getElementById(goBackTo(found))?.focus()}
        >
          {text.back}
        </button>
      </div>
    </section>
  )
}

interface Heading {
  icon: IconName
  title: string
}
const headingOfPlace = (place: string | undefined): Heading => {
  const { formData, look, quiz, request, languages } = messages.edit
  const language = languageOf(place)
  if (language) return { icon: 'languages', title: titleOfLanguage(language) }
  if (place === theLanguages) return { icon: 'languages', title: languages.title }
  if (place === theQuiz) return { icon: 'quiz', title: quiz.title }
  if (place === theRequest) return { icon: 'request', title: request.title }
  return place === theLook ? { icon: 'look', title: look.title } : { icon: 'form', title: formData }
}
const headingOfPart = (found: Found): Heading => {
  if (found.kind === 'question') {
    const kind = kindOfQuestion(found.part)
    return { icon: kind, title: types[kind].title }
  }
  if (found.kind === 'team') return { icon: 'group', title: messages.edit.team.name }
  return { icon: found.kind === 'page' ? 'form' : 'block', title: messages.edit[found.kind] }
}
const goBackTo = (found: Found | undefined) => (found ? ids.pick(found.part.id) : ids.form)

function PartProperties({ found }: { found: Found }) {
  switch (found.kind) {
    case 'page':
      return <PageProperties page={found.part} total={found.total} />
    case 'team':
      return <TeamProperties team={found.part} />
    case 'block':
      return <BlockProperties block={found.part} page={found.page} />
    case 'question':
      return <QuestionProperties question={found.part} block={found.block} page={found.page} />
  }
}

function FormProperties({ form, onChangeAddress }: { form: Form; onChangeAddress: ChangeAddress }) {
  const { writeForm } = useEditor()
  const { host } = location
  /** The ones that can be left blank. */
  const optional = (name: 'summary' | 'responsible' | 'audience' | 'contact' | 'purpose' | 'retention') => ({
    id: `form-${name}`,
    value: form[name],
    onChange: (value: string) => writeForm({ [name]: value || undefined }, name),
  })
  return (
    <>
      <TextProperty
        id={ids.firstProperty}
        label={text.title}
        rows={2}
        value={form.title}
        onChange={(title) => writeForm({ title }, 'title')}
      />
      <AddressProperty host={host} onChange={onChangeAddress} />
      <TextProperty
        {...optional('summary')}
        label={text.form.summary}
        help={text.form.summaryHelp}
        rows={2}
      />
      <Description part={form} help={text.form.descriptionHelp} rows={3} onChange={writeForm} />
      <TextProperty
        {...optional('responsible')}
        label={messages.fill.responsible}
        help={text.form.responsibleHelp}
      />
      <TextProperty {...optional('audience')} label={messages.fill.audience} />
      <TextProperty {...optional('contact')} label={messages.fill.contact} help={text.form.contactHelp} />
      <TextProperty
        {...optional('purpose')}
        label={text.form.purpose}
        help={text.form.purposeHelp}
        rows={2}
      />
      <TextProperty {...optional('retention')} label={text.form.retention} help={text.form.retentionHelp} />
      <CheckProperty
        label={text.form.numbered}
        help={text.form.numberedHelp}
        isChecked={form.numbered ?? false}
        onChange={(isNumbered) => writeForm({ numbered: isNumbered || undefined })}
      />
      <CheckProperty
        label={text.form.hideSteps}
        help={text.form.hideStepsHelp}
        whyNot={form.pages.length === 1 ? text.form.noSteps : undefined}
        isChecked={form.hideSteps ?? false}
        onChange={(isHidden) => writeForm({ hideSteps: isHidden || undefined })}
      />
    </>
  )
}

/** It is changed when it is finished, and not while it is written: until then it would be another address. */
function AddressProperty({ host, onChange }: { host: string; onChange: ChangeAddress }) {
  const { slug, state } = useManagedForm()
  const [written, setWritten] = useState(slug)
  const [last, setLast] = useState(slug)
  const [problem, setProblem] = useState<string>()
  const isChanging = useRef(false)
  if (slug !== last) {
    setLast(slug)
    setWritten(slug)
  }
  const finish = async () => {
    // To accept it with the Enter key, and then to go to another field, finishes it twice.
    if (isChanging.current) return
    const next = written.trim() ? slugFrom(written) : slug
    setWritten(next)
    if (next === slug) return setProblem(undefined)
    if (!isSlug(next)) return setProblem(text.form.addressReserved)
    isChanging.current = true
    setProblem(await onChange(next))
    isChanging.current = false
  }
  const help = [text.form.addressHelp(host), ...(state === 'open' ? [text.form.addressOpen] : [])].join('. ')
  return (
    <FinishedProperty
      id="form-address"
      label={text.form.address}
      help={help}
      value={written}
      problem={problem}
      onChange={setWritten}
      onFinish={() => void finish()}
    />
  )
}

function PageProperties({ page, total }: { page: Page; total: number }) {
  const { write } = useEditor()
  return (
    <>
      <TextProperty
        id={ids.firstProperty}
        label={text.title}
        help={total === 1 ? text.page.onlyTitleHelp : text.page.titleHelp}
        value={page.title}
        onChange={(title) => write(page.id, { title }, 'title')}
      />
      <Description
        part={page}
        help={text.page.descriptionHelp}
        onChange={(changes, field) => write(page.id, changes, field)}
      />
      <EndProperty page={page} />
      {total > 1 && <ConditionProperty part={page} />}
    </>
  )
}

/** What the unit fills in. */
function TeamProperties({ team }: { team: Page }) {
  const { write } = useEditor()
  return (
    <>
      <p className="prop__help">{text.team.help}</p>
      <TextProperty
        id={ids.firstProperty}
        label={text.title}
        help={text.team.titleHelp}
        value={team.title}
        onChange={(title) => write(team.id, { title }, 'title')}
      />
      <Description
        part={team}
        help={text.team.descriptionHelp}
        onChange={(changes, field) => write(team.id, changes, field)}
      />
    </>
  )
}

interface DescriptionProps {
  part: Form | Page | Block
  help: string
  rows?: number
  onChange: (changes: Pick<FormChanges, 'description' | 'format'>, field: string) => void
}

const Description = ({ part, help, rows = 2, onChange }: DescriptionProps) => (
  <RichProperty
    id="description"
    kind="long"
    label={text.description}
    help={help}
    rows={rows}
    value={part.description}
    marks={part.format?.description}
    onChange={({ text: description, marks }) =>
      onChange(
        { description: description || undefined, format: withMarks(part.format, 'description', marks) },
        'description',
      )
    }
  />
)

function BlockProperties({ block, page }: { block: Block; page: Page }) {
  const { state, problems, write, moveInside } = useEditor()
  const problem = problems.get(block.id)
  const { pages, team } = state.form
  const isOfTeam = page === team
  return (
    <>
      <TextProperty
        id={ids.firstProperty}
        label={text.title}
        value={block.title}
        onChange={(title) => write(block.id, { title: title || undefined }, 'title')}
      />
      <Description
        part={block}
        help={text.block.descriptionHelp}
        onChange={(changes, field) => write(block.id, changes, field)}
      />
      <MediaProperties part={block} />
      <CheckProperty
        label={text.block.shuffle}
        help={text.block.shuffleHelp}
        isChecked={block.shuffle ?? false}
        onChange={(isShuffled) => write(block.id, { shuffle: isShuffled || undefined })}
      />
      <SelectProperty
        id="notice"
        label={text.block.notice}
        help={block.notice === 'stop' ? text.block.stopHelp : undefined}
        problem={problem?.isNotice ? problem.what : undefined}
        value={block.notice ?? ''}
        onChange={(notice) => write(block.id, { notice: (notice || undefined) as Notice | undefined })}
      >
        <option value="">{text.block.usual}</option>
        {/* What the unit fills in is never sent: there is nothing to stop. */}
        {notices
          .filter((notice) => notice !== 'stop' || !isOfTeam)
          .map((notice) => (
            <option key={notice} value={notice}>
              {text.block.notices[notice]}
            </option>
          ))}
      </SelectProperty>
      <ConditionProperty part={block} />
      {!isOfTeam && pages.length > 1 && (
        <SelectProperty
          id="where"
          label={text.where}
          value={page.id}
          onChange={(into) => moveInside(block.id, into)}
        >
          {pages.map((each, index) => (
            <option key={each.id} value={each.id}>
              {text.pageNumber(index + 1, nameOfPage(each))}
            </option>
          ))}
        </SelectProperty>
      )}
    </>
  )
}

/** Of what the unit fills in of a request: the states for which it is. */
function StatesProperty({ question }: { question: Question }) {
  const { state, write } = useEditor()
  const states = statesToPut(state.form)
  const { id, told, forStates: chosen = [] } = question
  const isFixed = isCalculated(question)
  // What is calculated, and nobody else reads, is the same in all of them.
  if (states.length === 0 || (isFixed && !told && chosen.length === 0)) return null
  const known = states.map((each) => ({ id: each.id, name: nameOfState(state.form, each) }))
  const gone = chosen.filter((each) => !states.some((other) => other.id === each))
  const all = [...known, ...gone.map((each) => ({ id: each, name: text.team.stateGone }))]
  const choose = (one: string, isChosen: boolean) => {
    const next = all
      .map((each) => each.id)
      .filter((each) => (each === one ? isChosen : chosen.includes(each)))
    write(id, { forStates: next.length > 0 ? next : undefined })
  }
  return (
    <fieldset className="prop" aria-describedby={`${ids.forStates}-help`}>
      <legend className="question__label">{isFixed ? text.team.toldIn : text.team.neededFor}</legend>
      <div className="options">
        {all.map((each, index) => (
          <label key={each.id} className="option">
            <input
              id={index === 0 ? ids.forStates : undefined}
              className="option__mark"
              type="checkbox"
              checked={chosen.includes(each.id)}
              onChange={({ target }) => choose(each.id, target.checked)}
            />
            <OptionText name={each.name} />
          </label>
        ))}
      </div>
      <p className="prop__help" id={`${ids.forStates}-help`}>
        {isFixed ? text.team.toldInHelp : text.team.neededForHelp}
      </p>
    </fieldset>
  )
}

interface QuestionPropertiesProps {
  question: Question
  block: Block
  page: Page
}

function QuestionProperties({ question, block, page: ownPage }: QuestionPropertiesProps) {
  const { state, write, moveInside } = useEditor()
  const { team, quiz } = state.form
  const isOfTeam = ownPage === team
  /** It can only be with the ones that are answered by the same person. */
  const pages = isOfTeam ? [ownPage] : state.form.pages
  const { id, format } = question
  const consent = question.type === 'consent' ? text.question.consent : undefined
  const isOnlyCalculated = isCalculated(question)
  return (
    <>
      <RichProperty
        id={ids.firstProperty}
        label={consent?.label ?? text.question.label}
        value={question.label}
        marks={format?.label}
        onChange={({ text: label, marks }) =>
          write(id, { label, format: withMarks(format, 'label', marks) }, 'label')
        }
      />
      <RichProperty
        id="help"
        kind="long"
        label={consent?.help ?? text.question.help}
        help={consent?.helpHelp}
        {...(consent && { rows: 5 })}
        value={question.help}
        marks={format?.help}
        onChange={({ text: help, marks }) =>
          write(id, { help: help || undefined, format: withMarks(format, 'help', marks) }, 'help')
        }
      />
      {isOfTeam ? (
        <>
          <CheckProperty
            label={text.team.told}
            help={text.team.toldHelp(statesFor(state.form, question))}
            isChecked={question.told ?? false}
            onChange={(isTold) => write(id, { told: isTold || undefined })}
          />
          <StatesProperty question={question} />
        </>
      ) : (
        <CheckProperty
          label={text.question.required}
          help={consent?.requiredHelp}
          whyNot={isOnlyCalculated ? messages.edit.calculation.noneRequires : undefined}
          isWhyKnown
          isChecked={question.required ?? false}
          onChange={(isRequired) => write(id, { required: isRequired || undefined })}
        />
      )}
      {block.shuffle && (
        <CheckProperty
          label={text.question.fixed}
          help={text.question.fixedHelp}
          isChecked={question.fixed ?? false}
          onChange={(isFixed) => write(id, { fixed: isFixed || undefined })}
        />
      )}
      <MediaProperties part={question} />
      <OwnProperties
        question={question}
        isOfTeam={isOfTeam}
        onChange={(changes, field) => write(id, changes, field)}
      />
      {quiz && !isOfTeam && canScore(question) && <SaidProperty question={question} />}
      {hasLimits(question) && (
        <TextProperty
          id="message"
          label={text.question.message}
          help={text.question.messageHelp}
          value={question.message}
          onChange={(message) => write(id, { message: message || undefined }, 'message')}
        />
      )}
      {!isOfTeam && <OutcomesProperty question={question} page={ownPage} />}
      <ConditionProperty part={question} />
      {!isOnlyCalculated && !isOfTeam && <ConditionProperty part={question} name="requiredIf" />}
      {pages.flatMap(({ blocks }) => blocks).length > 1 && (
        <SelectProperty
          id="where"
          label={text.where}
          value={block.id}
          onChange={(into) => moveInside(id, into)}
        >
          {pages.map((page) => (
            <Blocks key={page.id} page={page} label={placeName(state.form, page)} />
          ))}
        </SelectProperty>
      )}
    </>
  )
}

const Blocks = ({ page, label }: { page: Page; label: string }): ReactNode => (
  <optgroup label={label}>
    {page.blocks.map((block) => (
      <option key={block.id} value={block.id}>
        {nameOf({ kind: 'block', part: block })}
      </option>
    ))}
  </optgroup>
)
