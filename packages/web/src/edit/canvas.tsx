import {
  type Block,
  calculationOf,
  correctorOf,
  findPart,
  pointsOf,
  type Question,
  questionsOf,
  requiredIfOf,
  rightText,
  withNumber,
  withoutPoints,
} from '@kaduforms/core'
import { blockClass, NoticeMark } from '../fill/notice.tsx'
import { Picture } from '../fill/picture.tsx'
import { MoreHelp } from '../fill/more-help.tsx'
import { LongText } from '../fill/rich-text.tsx'
import { VideoFigure } from '../fill/video.tsx'
import { Handouts } from '../fill/handouts.tsx'
import { QuestionField } from '../fill/question.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { AddMenu, QuestionTypes } from './add-menu.tsx'
import { sourceOfOptions } from './branches.ts'
import { When } from './condition.tsx'
import { There, usePeopleAt } from './company.tsx'
import { useEditor } from './context.ts'
import { pageOf } from './history.ts'
import { ids } from './ids.ts'
import { ItemBar } from './item-bar.tsx'
import { missingIn } from './key.ts'
import { kindOfQuestion, nameOf, statesFor, untitled } from './names.ts'
import { PageEnd } from './routes.tsx'
import { TeamNotes } from './team-notes.tsx'

const text = messages.edit

/** In the middle: a page, as who answers will see it. What is pressed is selected. */
export function Canvas() {
  const { state, addBlock } = useEditor()
  const page = pageOf(state)
  const isOfTeam = page === state.form.team
  const isBlank = questionsOf(isOfTeam ? [page] : state.form.pages).length === 0
  const name = nameOf({ kind: isOfTeam ? 'team' : 'page', part: page })
  return (
    <section
      className="editor__form"
      id={ids.form}
      aria-label={isOfTeam ? name : `${text.page}: ${name}`}
      tabIndex={-1}
    >
      <div className="pickable pickable--page">
        <div className="page__head">
          <h2 className={isOfTeam ? '' : untitled(page.title)}>{name}</h2>
          {!isOfTeam && (
            <p className="page__note">
              {messages.fill.requiredNoteStart} <span className="question__required">*</span>{' '}
              {messages.fill.requiredNote}
            </p>
          )}
        </div>
        {isOfTeam && (
          <p className="only-team">
            <Icon name="hide" />
            {text.team.note}
          </p>
        )}
        <When part={page} />
        {page.description && (
          <LongText className="page__description" text={page.description} marks={page.format?.description} />
        )}
        <MoreHelp part={page.id} name={page.title} text={page.moreHelp} isSample />
        <Pick id={page.id} name={isOfTeam ? name : `${text.page}: ${name}`} />
      </div>
      {page.blocks.map((block) => (
        <BlockPart key={block.id} block={block} isBlank={isBlank} isOfTeam={isOfTeam} />
      ))}
      <button type="button" className="add-block" onClick={() => addBlock(page)}>
        <Icon name="plus" />
        {text.addBlock}
      </button>
      {!isOfTeam && <PageEnd page={page} />}
    </section>
  )
}

/** The pieces are the real ones, and cannot be used here: a button over each one selects it. */
function Pick({ id, name }: { id: string; name: string }) {
  const { state, select } = useEditor()
  return (
    <button
      type="button"
      className="pick"
      id={ids.pick(id)}
      aria-label={name}
      aria-current={state.selected === id ? 'true' : undefined}
      onClick={() => select(id)}
    />
  )
}

interface BlockProps {
  block: Block
  isBlank: boolean
  /** The unit fills it in. */
  isOfTeam: boolean
}

function BlockPart({ block, isBlank, isOfTeam }: BlockProps) {
  const { problems, addQuestion } = useEditor()
  const { id, title, description, format, image, video, documents, shuffle, questions } = block
  const name = nameOf({ kind: 'block', part: block })
  const last = questions.length - 1
  return (
    <section
      className={`${blockClass(block)}${block.showIf || problems.has(id) ? ' block--when' : ''}`}
      // Without a title, all of them would be the same place.
      aria-labelledby={untitled(title) ? undefined : `title-${id}`}
    >
      <div className="pickable">
        <NoticeMark block={block} />
        <h3 className={`block__title ${untitled(title)}`} id={`title-${id}`}>
          {name}
        </h3>
        {shuffle && (
          <p className="block__order">
            <Icon name="shuffle" />
            {text.shuffled}
          </p>
        )}
        <When part={block} />
        {description && (
          <LongText className="block__description" text={description} marks={format?.description} />
        )}
        <MoreHelp part={id} name={title} text={block.moreHelp} isSample />
        {image && <Picture image={image} />}
        {video && <VideoFigure video={video} isSample />}
        {documents && <Handouts documents={documents} isSample />}
        <Pick id={id} name={`${text.block}: ${name}`} />
      </div>
      {questions.length > 0 && (
        <div className="questions">
          {questions.map((question, index) => (
            <QuestionPart key={question.id} question={question} isLast={index === last} isOfTeam={isOfTeam} />
          ))}
        </div>
      )}
      {isBlank ? (
        <div className="first">
          <p className="message__title">{(isOfTeam ? text.team : text).first.title}</p>
          <p className="message__text">{(isOfTeam ? text.team : text).first.detail}</p>
          <QuestionTypes
            isFirst={!isOfTeam}
            isOfTeam={isOfTeam}
            onChoose={(type) => addQuestion(type, { inside: id })}
          />
        </div>
      ) : (
        <AddMenu
          className="add-last"
          where={text.addQuestionTo(name)}
          isOfTeam={isOfTeam}
          onChoose={(type) => addQuestion(type, { inside: id })}
        />
      )}
    </section>
  )
}

interface QuestionProps {
  question: Question
  isLast: boolean
  isOfTeam: boolean
}

function QuestionPart({ question, isLast, isOfTeam }: QuestionProps) {
  const { state, problems, addQuestion } = useEditor()
  const { id } = question
  const { form } = state
  const isSelected = state.selected === id
  const people = usePeopleAt(id)
  const isQuiz = (form.quiz ?? false) && !isOfTeam
  const named = withNames(isQuiz ? question : withoutPoints(question))
  const name = nameOf({ kind: 'question', part: question })
  const classes = [
    'slot',
    isSelected && 'slot--chosen',
    untitled(question.label) && 'slot--untitled',
    (question.showIf ||
      requiredIfOf(question) ||
      sourceOfOptions(form, question) ||
      calculationOf(question) ||
      problems.has(id)) &&
      'slot--when',
    (question.showIf || problems.has(id)) && 'slot--sometimes',
  ]
  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <When part={question} />
      <QuestionField
        question={
          form.numbered && !isOfTeam
            ? withNumber(named, questionsOf(form.pages).indexOf(question) + 1)
            : named
        }
        value={undefined}
        problem={undefined}
        isSample
        note={
          isQuiz && pointsOf(question) > 0 ? (
            <Key question={named} />
          ) : (
            isOfTeam && (
              <TeamNotes
                question={question}
                states={statesFor(form, question)}
                isTold={question.told ?? false}
                who="answered"
              />
            )
          )
        }
        onChange={() => undefined}
        onLeave={() => undefined}
      />
      <Pick
        id={id}
        name={[
          name,
          text.types[kindOfQuestion(question)].name,
          ...(people.length > 0 ? [text.together.isHere(people.map((person) => person.name))] : []),
        ].join('. ')}
      />
      <There people={people} />
      {isSelected && <ItemBar found={findPart(form, id)!} />}
      {!isLast && (
        <AddMenu
          className="insert"
          where={text.addQuestionAfter(name)}
          isOfTeam={isOfTeam}
          onChoose={(next) => addQuestion(next, { after: id })}
        />
      )}
    </div>
  )
}

/** Under a question of a questionnaire, only here: which answer is right, or who corrects it. */
function Key({ question }: { question: Question }) {
  const missing = missingIn(question)
  if (missing)
    return (
      <p className="answer-key answer-key--missing">
        <Icon name="alert" />
        <span>{missing}</span>
      </p>
    )
  const isByHand = correctorOf(question) === 'person'
  const areSeveral = question.type === 'choices' && (question.answerKey?.right?.length ?? 0) > 1
  return (
    <p className="answer-key">
      <Icon name={isByHand ? 'person' : 'hit'} />
      {isByHand ? (
        <span>{text.quiz.byPerson}</span>
      ) : (
        <span>
          <b>{areSeveral ? text.quiz.rights : text.quiz.right}</b> {rightText(question)}
        </span>
      )}
    </p>
  )
}

/** What has no text yet says it, to have something to look at. */
const withNames = (question: Question): Question => ({
  ...question,
  label: question.label.trim() ? question.label : text.untitled.question,
  ...('options' in question && {
    options: question.options.map((option) => ({
      ...option,
      label: option.label.trim() ? option.label : text.untitled.option,
    })),
  }),
  ...('rows' in question && {
    rows: question.rows.map((row) => ({ ...row, label: row.label.trim() || text.untitled.row })),
  }),
  ...('columns' in question && {
    columns: question.columns.map((column) => ({
      ...column,
      label: column.label.trim() || text.untitled.column,
    })),
  }),
})
