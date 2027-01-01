import type { DeliverySheet, ManagedSubmission } from '@kaduforms/api'
import {
  type Answers,
  checkAmended,
  checkAnswer,
  checkWrittenFor,
  type Form,
  isCalculated,
  isOnlyOfSender,
  isSame,
  onDay,
  type Question,
  questionsOf,
  seenWith,
} from '@kaduforms/core'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { deliverOne } from '../api.ts'
import { CheckProperty } from '../edit/fields.tsx'
import { useAfterPress } from '../fill/after-press.ts'
import { QuestionField } from '../fill/question.tsx'
import { useToday } from '../fill/use-today.ts'
import { offeredIn, toValues, type Written, writtenFrom } from '../fill/written.ts'
import { BlocksToFill } from '../manage/blocks-to-fill.tsx'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { useLeaving } from '../manage/leaving.ts'
import { sayNext } from '../manage/notice-line.tsx'
import { focusOnWrong } from '../manage/unit.tsx'
import { messages } from '../messages.ts'
import { useWords } from '../words/reading-in.tsx'
import { EmptyMessage, Icon, useInstallation, useInstitution } from '../pages/parts.tsx'

const text = messages.deliveries.one

export interface OneToWrite {
  sheet: DeliverySheet
  /** The one that is going to be changed. */
  submission?: ManagedSubmission
}

/** To write by hand what one person is going to read, or to change it. */
export function DeliverOnePage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { sheet, submission } = useLoaderData<OneToWrite>()
  const back = `/manage/${slug}${submission ? `/submissions/${submission.number}` : ''}`
  const name = submission ? text.change(submission.number) : text.add
  return (
    <main className="page page--form">
      <title>{`${name} · ${title} · ${institution}`}</title>
      <Link className="back" to={back}>
        <Icon name="back" />
        {submission ? text.back(submission.number) : messages.sheet.back}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title">{name}</h2>
      </div>
      {sheet.form ? (
        <ToWrite form={sheet.form} left={sheet.left} submission={submission} back={back} />
      ) : (
        <div className="block">
          <EmptyMessage icon="sheet" {...messages.deliveries.sheet.nothingToFill} />
        </div>
      )}
    </main>
  )
}

/** Whose it is, as one question more. No other one has a capital letter in its identifier. */
const receiver: Question = {
  id: 'deliveryReceiver',
  type: 'email',
  label: messages.deliveries.sheet.email,
  help: text.receiverHelp,
  required: true,
}

interface Props {
  form: Form
  left: number | undefined
  submission: ManagedSubmission | undefined
  back: string
}

function ToWrite({ form: latest, left, submission, back }: Props) {
  const { slug } = useManagedForm()
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const { fill: words } = useWords()
  const afterPress = useAfterPress()
  const form = onDay(latest, useToday(useInstallation().timeZone))
  const kept = submission?.answers as Answers | undefined
  const before = submission?.deliveredTo ?? ''
  const [email, setEmail] = useState(before)
  /** Only what this person has written: the rest can change meanwhile. */
  const [mine, setMine] = useState<Written>({})
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set())
  const [isTried, setIsTried] = useState(false)
  const [isAsked, setIsAsked] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [failure, setFailure] = useState<string>()

  const written = { ...(kept && writtenFrom(questionsOf(seenWith(form, kept).pages), kept)), ...mine }
  const values = toValues(form, written)
  const { pages } = seenWith(form, values)
  const { answers, problems } = kept ? checkAmended(form, kept, values) : checkWrittenFor(form, values)
  const wrongEmail = checkAnswer(receiver, email).problem
  const isForAnother = email.trim().toLowerCase() !== before.toLowerCase()
  const isDirty = isForAnother || !isSame(kept ?? {}, answers)
  const blocker = useLeaving(isDirty && !isSaving)
  const whyNot = left === 0 ? messages.deliveries.sheet.tooMany(0) : undefined
  const canTell = left !== undefined && (!submission || isForAnother)
  const isTold = canTell && !whyNot && isAsked

  const change = (id: string, doIt: () => void) => {
    doIt()
    setFailure(undefined)
    setGone((ids) => new Set([...ids].filter((other) => other !== id)))
  }
  const leave = ({ id }: Question) => afterPress(() => setGone((ids) => new Set(ids).add(id)))
  const problemOf = (question: Question) => {
    const problem = problems.find((each) => each.question === question.id)
    if (isTried || isCalculated(question)) return problem
    return gone.has(question.id) && problem?.code !== 'missing' ? problem : undefined
  }
  const fail = (why: string) =>
    flushSync(() => {
      setIsSaving(false)
      setFailure(why)
    })
  const save = async () => {
    if (isSaving) return
    if (wrongEmail || problems.length > 0) {
      flushSync(() => setIsTried(true))
      return focusOnWrong('.amend')
    }
    setIsSaving(true)
    setFailure(undefined)
    const { number, changedAt } = submission ?? {}
    const given = { email: email.trim(), answers: values, isTold, ...(changedAt && { changedAt }) }
    const done = await deliverOne(slug, given, number).catch(() => ({ status: 0, error: undefined }))
    if ('number' in done) {
      sayNext({
        text: submission ? text.changed(isTold) : text.added(done.number, isTold),
        ...(!submission && { link: { to: `/manage/${slug}/deliver/new`, text: text.another } }),
      })
      return navigate(back)
    }
    // What somebody else has put is read under what this person has written.
    if (done.error === 'changed') await revalidate()
    fail(text.failures[done.error as keyof typeof text.failures] ?? messages.sheet.failed)
  }
  return (
    <>
      <div className="amend by-hand">
        <section className="block" aria-label={text.whose}>
          <div className="questions">
            {submission?.person ? (
              <div className="question">
                <p className="question__label">{receiver.label}</p>
                <p>{before}</p>
                <p className="amend__why">{text.hasReader}</p>
              </div>
            ) : (
              <QuestionField
                question={receiver}
                value={email}
                problem={
                  isTried || (gone.has(receiver.id) && wrongEmail?.code !== 'missing')
                    ? wrongEmail
                    : undefined
                }
                onChange={(value) => change(receiver.id, () => setEmail(String(value ?? '')))}
                onLeave={() => leave(receiver)}
              />
            )}
          </div>
        </section>
        {pages.map((page) => (
          <section key={page.id} className="amend__page" aria-labelledby={`page-${page.id}`}>
            <h3 id={`page-${page.id}`} className={page.title.trim() ? undefined : 'visually-hidden'}>
              {page.title.trim() || words.questions}
            </h3>
            <BlocksToFill page={page}>
              {(question) =>
                isOnlyOfSender(question) ? (
                  <div key={question.id} className="question amend__fixed">
                    <p className="question__label">{question.label}</p>
                    <p className="amend__why">{text.blank}</p>
                  </div>
                ) : (
                  <QuestionField
                    key={question.id}
                    question={question}
                    value={offeredIn(question, written[question.id])}
                    problem={problemOf(question)}
                    onChange={(value) =>
                      change(question.id, () => setMine((all) => ({ ...all, [question.id]: value })))
                    }
                    onLeave={() => leave(question)}
                  />
                )
              }
            </BlocksToFill>
          </section>
        ))}
        {canTell && (
          <CheckProperty
            label={messages.sheet.tell}
            help={text.tellHelp}
            whyNot={whyNot}
            isChecked={isAsked}
            onChange={setIsAsked}
          />
        )}
      </div>
      <div className="picked picked--state" role="group" aria-label={text.actions}>
        <p className="picked__failed" role="alert">
          {failure}
        </p>
        <div className="picked__do">
          <Link className="button" to={back}>
            {messages.confirm.cancel}
          </Link>
          <button
            type="button"
            className="button button--primary"
            aria-disabled={!isDirty || isSaving || undefined}
            onClick={() => void (isDirty && save())}
          >
            {text.save(Boolean(submission), isTold)}
          </button>
        </div>
      </div>
      {blocker.state === 'blocked' && (
        <Confirm
          title={text.leaving.title}
          detail={messages.reviewing.amending.leaving.detail}
          action={text.leaving.action}
          startsAtCancel
          onConfirm={async () => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </>
  )
}
