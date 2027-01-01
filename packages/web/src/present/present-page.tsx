import { canEdit, type ManagedForm, type Results } from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useLoaderData, useLocation, useNavigate, useSearchParams } from 'react-router'
import { createShort } from '../api.ts'
import { keptAs } from '../fill/kept.ts'
import { coverScores } from '../manage/covered.ts'
import { useAppliedLook } from '../look/apply.ts'
import { messages } from '../messages.ts'
import { Icon, Identity, useInstitution } from '../pages/parts.tsx'
import { qrOf } from '../share/qr.ts'
import { addressOf } from '../share/share-address.tsx'
import { atTime } from '../when.ts'
import { Bar, Moves } from './bar.tsx'
import { useKeys } from './keys.ts'
import { useLive } from './live.ts'
import { KeyList, QuestionList } from './panels.tsx'
import { type Asked, askedIn, few, nextOf, previousOf } from './questions.ts'
import { useAwake, useFullScreen, usePresenting } from './screen.ts'
import { type Hidden, Slide } from './slide.tsx'
import { Address, Code, type Where } from './where.tsx'

const text = messages.present

/** What there is in the address of a presentation. */
export interface Presentation {
  managed: ManagedForm
  results: Results
  form: Form
}

/** Whether this browser uses the letters. */
const letters = keptAs('present-letters')
const here = 'here'

/** A form in the wall of a room: how to get into it, and what is being answered to each question. */
export function PresentPage() {
  const { managed, results: first, form: firstForm } = useLoaderData<Presentation>()
  const { slug, title } = managed
  const institution = useInstitution()
  const { results, isLost } = useLive(slug, first)
  // It can be published again meanwhile.
  const form = results.form ?? firstForm
  const asked = useMemo(() => askedIn(form, results), [form, results])
  const { current, goTo: show } = useCurrent(asked)
  const where = useWhere(managed)
  const { isFull, change: changeFull } = useFullScreen()
  const leaveTo = useLeaveTo(slug)
  const navigate = useNavigate()
  usePresenting()
  useEffect(() => {
    // The table of this browser can be behind, or be what is seen when this is closed.
    if (managed.isQuiz) coverScores()
  }, [managed.isQuiz])
  useAwake()
  useAppliedLook(coloursOf(form))

  /** The code, over the question that was being seen. */
  const [isCodeSeen, setIsCodeSeen] = useState(false)
  const [open, setOpen] = useState<'keys' | 'questions'>()
  const [hasLetters, setHasLetters] = useState(letters.find(here) !== 'no')
  const { hidden, change: changeResults } = useHidden(current, managed.isQuiz)
  /** The question whose right answer is seen: in the next one, nobody has asked for it yet. */
  const [answered, setAnswered] = useState<number>()
  const isRightSeen = current?.right !== undefined && answered === current.number
  const isJoining = !current || isCodeSeen

  const goTo = (number: number) => {
    setAnswered(undefined)
    show(number)
  }
  const next = nextOf(asked, current?.number ?? 0)
  const goOn = isJoining && current ? () => setIsCodeSeen(false) : next && (() => goTo(next.number))
  const goBack = () => {
    if (isCodeSeen) return setIsCodeSeen(false)
    if (current) goTo(previousOf(asked, current.number)?.number ?? 0)
  }
  const canHide = !isJoining && hidden !== 'nobody'
  const changeRight =
    !isJoining && current.right !== undefined
      ? () => setAnswered(isRightSeen ? undefined : current.number)
      : undefined
  const list = asked.length > 0 ? () => setOpen('questions') : undefined
  useKeys(
    {
      ArrowRight: goOn,
      ArrowLeft: goBack,
      R: canHide ? changeResults : undefined,
      C: changeRight,
      Q: current && (() => setIsCodeSeen(!isCodeSeen)),
      L: list,
      F: changeFull,
      '?': () => setOpen('keys'),
      // In the whole screen, the browser uses it to leave it, and usually the page does not know.
      Escape: isFull ? changeFull : () => void navigate(leaveTo),
    },
    hasLetters,
  )

  return (
    <div className="show">
      <title>{`${title} · ${text.title} · ${institution}`}</title>
      <main className={`show__stage show__stage--${isJoining ? 'join' : 'question'}`}>
        {isJoining ? (
          <Join form={form} total={results.total} where={where} managed={managed} />
        ) : (
          <Slide
            key={current.question.id}
            slug={slug}
            asked={current}
            hidden={hidden}
            onShow={changeResults}
            showsRight={isRightSeen}
            where={where}
          />
        )}
      </main>
      {/* Who does not see the screen has pressed a key, and nothing around it has changed. */}
      <p className="visually-hidden" role="status">
        {isJoining
          ? form.title
          : `${text.placeHeard(current.number, asked.length)} ${current.question.label}`}
        {!isJoining && isRightSeen && ` ${text.rightHeard(current.right!)}`}
      </p>
      <Bar
        where={isJoining ? undefined : where}
        isLost={isLost}
        moves={
          isJoining ? (
            <Begin onPress={goOn}>{current ? text.goBack(current.number) : text.begin}</Begin>
          ) : (
            <Moves
              number={current.number}
              total={asked.length}
              hasLetters={hasLetters}
              onPrevious={goBack}
              onNext={goOn}
              onList={() => setOpen('questions')}
            />
          )
        }
        results={canHide ? { isHidden: Boolean(hidden), onChange: changeResults } : undefined}
        right={changeRight && { isShown: isRightSeen, onChange: changeRight }}
        onCode={isJoining ? undefined : () => setIsCodeSeen(true)}
        hasLetters={hasLetters}
        isFull={isFull}
        onFull={changeFull}
        onKeys={() => setOpen('keys')}
        leaveTo={leaveTo}
      />
      {open === 'keys' && (
        <KeyList
          isQuiz={managed.isQuiz}
          hasLetters={hasLetters}
          onLetters={(uses) => {
            setHasLetters(uses)
            letters.keep(here, uses ? 'yes' : 'no')
          }}
          onClose={() => setOpen(undefined)}
        />
      )}
      {open === 'questions' && (
        <QuestionList
          asked={asked}
          current={current?.number ?? 0}
          onChoose={(number) => {
            setOpen(undefined)
            setIsCodeSeen(false)
            goTo(number)
          }}
          onClose={() => setOpen(undefined)}
        />
      )}
    </div>
  )
}

/** The one of the form, over white: it is for a projector. */
function coloursOf({ look }: Form) {
  const { theme, color } = look ?? {}
  return { ...(theme && { theme }), ...(color && { color }) }
}

/** The question that is being seen is in the address, so that it is still there if the page is loaded again. Nothing at the beginning. */
function useCurrent(asked: Asked[]) {
  const [search, setSearch] = useSearchParams()
  const { state } = useLocation()
  const number = Number(search.get('question'))
  return {
    current: asked.find((each) => each.number === number),
    // The back button of the browser leaves the presentation.
    goTo: (next: number) =>
      setSearch(next === 0 ? {} : { question: `${next}` }, { replace: true, state: state as unknown }),
  }
}

/** Where it was opened from. */
function useLeaveTo(slug: string): string {
  const { state } = useLocation() as { state: { from?: string } | null }
  return state?.from ?? `/manage/${slug}/results`
}

/** Nothing if it is closed. The short address is made the first time that somebody who can presents it. */
function useWhere({ slug, short, role, state }: ManagedForm): Where | undefined {
  const [made, setMade] = useState(short)
  const isClosed = state === 'closed' || state === 'suspended'
  const hasToMake = canEdit(role) && !made && !isClosed
  const asked = useRef(false)
  useEffect(() => {
    if (!hasToMake || asked.current) return
    asked.current = true
    // Without it, the other one is also good.
    createShort(slug).then(
      (created) => setMade(created.short),
      () => undefined,
    )
  }, [hasToMake, slug])
  const name = made ?? slug
  const qr = useMemo(() => qrOf(addressOf(name)), [name])
  return isClosed ? undefined : { host: location.host, name, qr }
}

/** Whether the results of a question are seen. What is chosen is for all of them, except what people have written. */
function useHidden(current: Asked | undefined, isQuiz: boolean) {
  const [isHidden, setIsHidden] = useState<boolean>()
  /** What people have written is shown each time: the room can read anything there. */
  const [shown, setShown] = useState<string>()
  const hidden = ((): Hidden | undefined => {
    if (!current) return undefined
    const { question, results } = current
    if (results.answered === 0) return 'nobody'
    if (results.summary?.kind === 'texts') return shown === question.id ? undefined : 'written'
    // In a questionnaire, first the room thinks about it.
    if (isHidden === undefined) return results.answered < few ? 'few' : isQuiz ? 'chosen' : undefined
    return isHidden ? 'chosen' : undefined
  })()
  const change = () => {
    if (current?.results.summary?.kind === 'texts') setShown(hidden ? current.question.id : undefined)
    else setIsHidden(!hidden)
  }
  return { hidden, change }
}

interface JoinProps {
  form: Form
  total: number
  where: Where | undefined
  managed: ManagedForm
}

function Join({ form, total, where, managed: { state, opensAt } }: JoinProps) {
  return (
    <>
      <div className="show__join">
        <p className="identity">
          <Identity />
        </p>
        <h1>{form.title}</h1>
        <p className="show__how">{where ? text.scan : text.closed}</p>
        {where && (
          <p className="show__address">
            <Address where={where} />
          </p>
        )}
        {state === 'scheduled' && opensAt && (
          <p className="show__how">{text.opens(atTime(new Date(opensAt)))}</p>
        )}
        <p className="show__total">
          <b>{total.toLocaleString('es-ES')}</b> {text.answers(total)}
        </p>
      </div>
      {where && <Code where={where} />}
    </>
  )
}

/** The only control that looks like a button: it is the one that begins it. */
const Begin = ({ onPress, children }: { onPress: (() => void) | undefined; children: ReactNode }) =>
  onPress && (
    <button
      type="button"
      className="show__control show__control--main"
      aria-keyshortcuts="ArrowRight"
      onClick={onPress}
    >
      {children}
      <Icon name="next" />
    </button>
  )
