import {
  answerLines,
  type Answers,
  canPrefill,
  checkAnswer,
  type Form,
  type Question,
  questionsOf,
  slugFrom,
  writePrefill,
} from '@kaduforms/core'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { nameOfPage } from '../edit/names.ts'
import { fieldId, QuestionField } from '../fill/question.tsx'
import { toValues, type Written } from '../fill/written.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { AddressField } from './copy.tsx'
import { qrOf } from './qr.ts'
import { qrFiles } from './qr-code.tsx'
import { addressOf } from './share-address.tsx'

const text = messages.share.prefilled

/** As it is answered, without what is only to understand it better, and without having to answer it. */
function alone(question: Question): Question {
  const { image: _image, video: _video, documents: _documents, required: _required, ...rest } = question
  return rest as Question
}

/** To leave some questions answered in a link. It is not kept anywhere: it is all in the link. */
export function PrefilledLink({ form }: { form: Form }) {
  const [chosen, setChosen] = useState<string[]>([])
  const [written, setWritten] = useState<Written>({})
  /** The ones where somebody has already been: before that, what is wrong is not said. */
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const [added, setAdded] = useState<string>()
  const picker = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    if (added) document.getElementById(fieldId({ id: added } as Question))?.focus()
  }, [added])

  const questions = questionsOf(form.pages).filter(({ id }) => chosen.includes(id))
  const values = toValues(form, written)
  const checked = questions.map((question) => ({
    question,
    ...checkAnswer(alone(question), values[question.id]),
  }))
  const answers = Object.fromEntries(
    checked.flatMap(({ question: { id }, answer, problem }) => (answer && !problem ? [[id, answer]] : [])),
  ) as Answers
  const add = (id: string) => {
    setChosen([...chosen, id])
    setAdded(id)
  }
  const remove = (id: string) => {
    setChosen(chosen.filter((each) => each !== id))
    setAdded(undefined)
    const { [id]: _, ...others } = written
    setWritten(others)
    picker.current!.focus()
  }
  return (
    <section className="block block--short" aria-labelledby="prefilled">
      <h3 className="block__title" id="prefilled">
        {text.title}
      </h3>
      {checked.length > 0 && (
        <ul className="given">
          {checked.map(({ question, problem }) => (
            <li key={question.id} className="given__one">
              <QuestionField
                question={alone(question)}
                value={written[question.id]}
                problem={left.has(question.id) ? problem : undefined}
                onChange={(value) => setWritten({ ...written, [question.id]: value })}
                onLeave={() => setLeft(new Set(left).add(question.id))}
              />
              <IconButton
                icon="close"
                label={text.remove}
                longLabel={text.removeWhich(question.label)}
                onPress={() => remove(question.id)}
              />
            </li>
          ))}
        </ul>
      )}
      <div className="sharing__part">
        {chosen.length === 0 && <p className="sharing__text">{text.detail}</p>}
        <Picker form={form} chosen={chosen} picker={picker} onAdd={add} />
      </div>
      {Object.keys(answers).length > 0 && <Result form={form} answers={answers} />}
    </section>
  )
}

interface PickerProps {
  form: Form
  /** The ones that are already there. */
  chosen: string[]
  picker: RefObject<HTMLSelectElement | null>
  onAdd: (question: string) => void
}

const Options = ({ questions }: { questions: Question[] }) =>
  questions.map(({ id, label }) => (
    <option key={id} value={id}>
      {label}
    </option>
  ))

/** All the questions in a list, because there can be many and only one or two are left answered. */
function Picker({ form, chosen, picker, onAdd }: PickerProps) {
  const [next, setNext] = useState('')
  const pages = form.pages
    .map((page, index) => ({
      name: messages.edit.properties.pageNumber(index + 1, nameOfPage(page)),
      questions: questionsOf([page]).filter((each) => canPrefill(each) && !chosen.includes(each.id)),
    }))
    .filter(({ questions }) => questions.length > 0)
  if (pages.length === 0)
    return <p className="sharing__text">{chosen.length > 0 ? text.allOfThem : text.none}</p>
  const add = () => {
    if (!next) return picker.current!.focus()
    setNext('')
    onAdd(next)
  }
  return (
    <div className="share">
      <label className="share__label" htmlFor="which">
        {chosen.length > 0 ? text.another : text.which}
      </label>
      <div className="share__line">
        <select
          ref={picker}
          className="input"
          id="which"
          value={next}
          onChange={({ target }) => setNext(target.value)}
        >
          <option value="">{text.choose}</option>
          {form.pages.length === 1 ? (
            <Options questions={pages[0]!.questions} />
          ) : (
            pages.map(({ name, questions }) => (
              <optgroup key={name} label={name}>
                <Options questions={questions} />
              </optgroup>
            ))
          )}
        </select>
        <button type="button" className="button" onClick={add}>
          <Icon name="plus" />
          {text.add}
        </button>
      </div>
    </div>
  )
}

/** The link, once there is something in it. */
function Result({ form, answers }: { form: Form; answers: Answers }) {
  const { slug } = useManagedForm()
  const link = `${addressOf(slug)}#${new URLSearchParams(writePrefill(form, answers))}`
  const qr = useMemo(() => qrOf(link), [link])
  // Several of them can be downloaded, one for each place.
  const name = slugFrom(
    [
      slug,
      ...questionsOf(form.pages).flatMap((question) =>
        Object.hasOwn(answers, question.id) ? answerLines(question, answers[question.id]!) : [],
      ),
    ].join(' '),
  )
  return (
    <div className="sharing__result">
      <AddressField
        label={text.link}
        value={link}
        help={qr ? text.isPublic : `${text.isPublic} ${text.noQr}`}
      >
        {qr && (
          <Menu
            look="button"
            summary={
              <>
                <Icon name="qr" />
                {text.itsQr}
                <Icon name="menu" />
              </>
            }
          >
            {(close) => (
              <ul>
                {qrFiles.map(({ name: kind, detail, save }) => (
                  <li key={kind}>
                    <button
                      type="button"
                      className="menu__item"
                      onClick={() => {
                        void save(qr, name)
                        close()
                      }}
                    >
                      {kind}
                      <span>{detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Menu>
        )}
      </AddressField>
    </div>
  )
}
