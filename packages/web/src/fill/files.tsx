import {
  acceptedText,
  acceptOf,
  formatSize,
  kindOfFile,
  kindsOf,
  mostFilesOf,
  problemText,
} from '@kaduforms/core'
import {
  createContext,
  type DragEvent,
  use,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import type { Filling } from './filling.ts'
import {
  type Attached,
  attachedTo,
  canTryAgain,
  type FileProblem,
  type FileQuestion,
  isPending,
  keptIn,
  startUploads,
  type Upload,
  type Uploads,
} from './uploads.ts'
import type { Written } from './written.ts'

interface Sender extends Uploads {
  /** What has already arrived, and nobody wants to send. */
  forget: (id: string) => void
}
const none: Sender = {
  read: () => nothing,
  watch: () => () => undefined,
  add: () => undefined,
  tryAgain: () => undefined,
  remove: () => undefined,
  stop: () => undefined,
  forget: () => undefined,
}
const nothing = { uploads: [] }

/** Where the files of a form are being sent. */
export const FileSender = createContext<Sender>(none)

/** To send files until the page is left. */
export function useSender(
  { attach, forgetFile }: Pick<Filling, 'attach' | 'forgetFile'>,
  onArrived: Parameters<typeof startUploads>[1],
): Sender {
  const [sender] = useState(() => ({ ...startUploads(attach, onArrived), forget: forgetFile }))
  useEffect(() => sender.stop, [sender])
  const isBusy = useSyncExternalStore(sender.watch, sender.read).uploads.some(isPending)
  useEffect(() => {
    if (!isBusy) return undefined
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [isBusy])
  return sender
}

interface Props {
  question: FileQuestion
  id: string
  /** What there is in the field, as `Written` keeps it. */
  value: unknown
  /** Whether what is wrong is the question, and not one of its files. */
  isWrong: boolean
  describedBy: string | undefined
  onChange: (value: unknown) => void
}

/** To choose files, and how each one goes. */
export function Files({ question, id, value, isWrong, describedBy, onChange }: Props) {
  const words = useWords()
  const text = words.fill.files
  const { files: accepted } = useInstallation()
  const sender = use(FileSender)
  const { uploads, last } = useSyncExternalStore(sender.watch, sender.read)
  const written: Written = { [question.id]: value }
  const files = attachedTo(question.id, written, uploads)
  const most = mostFilesOf(question)
  const room = most - files.filter(({ state }) => state !== 'failed').length
  const [isOver, setIsOver] = useState(false)
  const chooseId = useId()
  const refocus = useRef(false)
  // What had the focus is no longer there: it goes to what is in its place.
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    document.getElementById(id)?.focus()
  })
  useNoOpening()

  if (!accepted)
    return (
      <p className="files__full" id={id} tabIndex={-1}>
        {text.notHere}
      </p>
    )

  const add = (list: FileList | null) => {
    if (!list || list.length === 0) return
    refocus.current = list.length >= room
    sender.add(question, [...list], room, accepted.limit)
  }
  const remove = ({ key, id: own }: Attached) => {
    refocus.current = true
    sender.remove(key)
    if (!own) return
    // What was sent before, and is being changed, is only taken away when it is sent again.
    if (keptIn(value).find((each) => each.id === own)?.until) sender.forget(own)
    onChange(keptIn(value).filter((each) => each.id !== own))
  }
  const drag = {
    onDragOver: (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setIsOver(true)
    },
    onDragLeave: ({ currentTarget, relatedTarget }: DragEvent) =>
      currentTarget.contains(relatedTarget as Node | null) || setIsOver(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      setIsOver(false)
      add(event.dataTransfer.files)
    },
  }
  const limits = `${id}-limits`
  const isOne = most === 1
  // A phone offers the camera.
  const hasCamera = kindsOf(question)?.includes('image') ?? true
  const choose = isOne ? text.chooseOne : text.choose
  return (
    <div className="files">
      <p className="visually-hidden" role="status">
        {last?.question === question.id && saidOf(last, question, words)}
      </p>
      <p className="files__limits" id={limits}>
        {acceptedText(question, accepted.limit, words.language)}
      </p>
      {room > 0 ? (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Without dropping them, they are chosen.
        <label className={`files__add${isOver ? ' files__add--over' : ''}`} {...drag}>
          <input
            className="visually-hidden"
            type="file"
            id={id}
            multiple={!isOne}
            accept={acceptOf(question)}
            aria-invalid={isWrong || undefined}
            aria-labelledby={`${id}-label ${chooseId}`}
            aria-describedby={[limits, describedBy].filter(Boolean).join(' ')}
            onChange={({ target }) => {
              add(target.files)
              // To choose the same one again is also a change.
              target.value = ''
            }}
          />
          <span className="button" id={chooseId}>
            <Icon name="attach" />
            {hasCamera ? (
              <>
                <span className="files__mouse">{choose}</span>
                <span className="files__touch">{text.orPhoto(choose)}</span>
              </>
            ) : (
              choose
            )}
          </span>
          <span className="files__or">{(isOver ? text.drop : text.orDrop)[isOne ? 'one' : 'several']}</span>
          {!isOne && <span className="files__count">{text.count(most - room, most)}</span>}
        </label>
      ) : (
        !isOne && (
          <p className="files__full" id={id} tabIndex={-1}>
            {text.full(most)}
          </p>
        )
      )}
      {files.length > 0 && (
        <ul
          className="files__list"
          aria-label={text.listOf(question.label)}
          {...(room <= 0 && isOne && { id, tabIndex: -1 })}
        >
          {files.map((file) => (
            <FileLine
              key={file.key}
              file={file}
              question={question}
              checking={accepted.areScanned ? text.scanning : text.keeping}
              onAgain={() => sender.tryAgain(file.key)}
              onRemove={() => remove(file)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

interface LineProps {
  file: Attached
  question: FileQuestion
  checking: string
  onAgain: () => void
  onRemove: () => void
}

function FileLine({ file, question, checking, onAgain, onRemove }: LineProps) {
  const words = useWords()
  const { files: text, error } = words.fill
  const { name, size, state, progress, problem } = file
  const percent = Math.floor(progress * 100)
  return (
    <li className={`file${problem ? ' file--wrong' : ''}`}>
      <Icon name={problem ? 'alert' : iconOf(name)} />
      <span className="file__name">{name}</span>
      <span className="file__state">
        {problem ? (
          <>
            <span className="visually-hidden">{error}</span> {textOf(problem, question, file, words)}
          </>
        ) : state === 'kept' ? (
          <>
            <Icon name="check" />
            <span className="visually-hidden">{text.sent},</span> {formatSize(size, words.language)}
          </>
        ) : state === 'sending' ? (
          text.sending(percent)
        ) : (
          checking
        )}
      </span>
      <span className="file__actions">
        {problem && canTryAgain(problem) && <Action label={text.again} name={name} onClick={onAgain} />}
        <Action label={isPending(file) ? text.cancel : text.remove} name={name} onClick={onRemove} />
      </span>
      {isPending(file) && (
        <progress
          className="file__bar"
          max={100}
          aria-label={`${state === 'sending' ? text.sendingName : checking} ${words.quoted(name)}`}
          // Without it, it is not known how much is left.
          {...(state === 'sending' && { value: percent })}
        />
      )}
    </li>
  )
}

function Action({ label, name, onClick }: { label: string; name: string; onClick: () => void }) {
  const { quoted } = useWords()
  return (
    <button type="button" className="link-button" onClick={onClick}>
      {label}
      <span className="visually-hidden"> {quoted(name)}</span>
    </button>
  )
}

export const iconOf = (name: string) => (kindOfFile(name) === 'image' ? 'picture' : 'sheet')

function textOf(
  problem: FileProblem,
  question: FileQuestion,
  { size }: Pick<Attached, 'size'>,
  { language, fill: { files: text } }: Words,
): string {
  const { code } = problem
  if (code === 'no-room') return text.noRoom(problem.limit)
  if (code === 'too-heavy' && 'limit' in problem && problem.limit !== undefined)
    return text.tooHeavy(formatSize(size, language), Number(problem.limit))
  if (code in text.problems) return text.problems[code as keyof typeof text.problems]
  return problemText(problem as Parameters<typeof problemText>[0], question, language)
}

/** What has just happened to one. */
function saidOf({ state, file, problem }: Upload, question: FileQuestion, words: Words): string {
  const { files: text } = words.fill
  if (state === 'failed' && problem) return `${file.name}: ${textOf(problem, question, file, words)}`
  return `${state === 'arrived' ? text.sent : text.sendingName}: ${file.name}`
}

const hasFiles = ({ dataTransfer }: Pick<globalThis.DragEvent, 'dataTransfer'> | DragEvent) =>
  dataTransfer?.types.includes('Files') ?? false

/** A file that falls out of its place would be opened by the browser instead of the form. */
function useNoOpening() {
  useEffect(() => {
    const ignore = (event: globalThis.DragEvent) => {
      if (event.defaultPrevented || !hasFiles(event)) return
      event.preventDefault()
      event.dataTransfer!.dropEffect = 'none'
    }
    addEventListener('dragover', ignore)
    addEventListener('drop', ignore)
    return () => {
      removeEventListener('dragover', ignore)
      removeEventListener('drop', ignore)
    }
  }, [])
}

/** The ones that are still on their way, as `withUploads` calls them. */
export function usePending(): ReadonlySet<string> {
  const sender = use(FileSender)
  const { uploads } = useSyncExternalStore(sender.watch, sender.read)
  return new Set(uploads.filter(isPending).map(({ key }) => key))
}
