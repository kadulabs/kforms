import { canEdit, mostInLayout, type Results, type SummaryChart } from '@kaduforms/api'
import { type Form, questionsOf } from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, Navigate, useLoaderData, useNavigate } from 'react-router'
import { keepSummaryLayout } from '../api.ts'
import { PickList } from '../collections/pick-list.tsx'
import { described, Property } from '../edit/fields.tsx'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { useLeaving } from '../manage/leaving.ts'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import {
  aboutIn,
  chartOf,
  type DraftChart,
  type DraftPart,
  draftOf,
  groupsFor,
  layoutOf,
  movedChart,
  movedPart,
  nameIn,
  newPart,
  withCharts,
  withoutChart,
} from './arranging.ts'
import { BackToSummary } from './written.tsx'

const text = messages.results.layout

/** To choose the charts that are seen first in the summary, in which order and under which titles. */
export function ArrangePage() {
  const institution = useInstitution()
  const { slug, title, role } = useManagedForm()
  const { form, layout } = useLoaderData<Results & { form: Form }>()
  const navigate = useNavigate()
  const [first] = useState(() => draftOf(layout))
  const [parts, setParts] = useState(first)
  /** The part to which some charts are being added. */
  const [adding, setAdding] = useState<string>()
  /** What has just been done, for who does not see it. */
  const [said, setSaid] = useState('')
  const [status, setStatus] = useState<'saving' | 'saved' | 'failed' | 'empty'>()
  const addPart = useRef<HTMLButtonElement>(null)
  const isDirty = JSON.stringify(layoutOf(parts)) !== JSON.stringify(layoutOf(first))
  const blocker = useLeaving(isDirty && status !== 'saving' && status !== 'saved')
  const summary = `/manage/${slug}/results`
  if (!canEdit(role)) return <Navigate to={summary} replace />

  const change = (next: DraftPart[], what = '') => {
    setParts(next)
    setSaid(what)
    setStatus(undefined)
  }
  const save = async (next: DraftPart[]) => {
    if (status === 'saving') return
    const kept = layoutOf(next)
    if (kept.parts.length === 0 && !layout) return setStatus('empty')
    // What is left behind is already kept.
    flushSync(() => setStatus('saving'))
    try {
      await keepSummaryLayout(slug, kept)
      sayNext({ text: kept.parts.length > 0 ? text.saved : text.asAlways })
      await navigate(summary)
    } catch {
      setStatus('failed')
    }
  }
  const remove = (part: DraftPart) => {
    change(
      parts.filter(({ key }) => key !== part.key),
      text.partRemoved,
    )
    addPart.current!.focus()
  }
  return (
    <main className="page page--list page--passing">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <BackToSummary />
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        <p className="page__text">{text.detail}</p>
      </div>
      <div className="passing">
        {parts.map((part, index) => (
          <PartEditor
            key={part.key}
            part={part}
            number={index + 1}
            total={parts.length}
            form={form}
            onRename={(name) => change(parts.with(index, { ...part, title: name }))}
            onCompare={(chart, by) => {
              const { by: _before, ...rest } = chart
              const next = { ...rest, ...(by && { by }) }
              change(
                parts.with(index, {
                  ...part,
                  charts: part.charts.map((each) => (each.key === chart.key ? next : each)),
                }),
              )
            }}
            onMove={(step) =>
              change(movedPart(parts, part.key, step), text.partMoved(index + 1 + step, parts.length))
            }
            onMoveChart={(chart, step) => {
              const next = movedChart(parts, chart.key, step)
              change(next, placeOf(next, chart, form))
            }}
            canMoveChart={(chart, step) => movedChart(parts, chart.key, step) !== parts}
            onRemoveChart={(chart) =>
              change(withoutChart(parts, chart.key), text.removed(nameOf(form, chart)))
            }
            onRemove={() => remove(part)}
            onAdd={() => setAdding(part.key)}
          />
        ))}
        <div>
          <button
            type="button"
            ref={addPart}
            className="button"
            aria-disabled={parts.length >= mostInLayout.parts || undefined}
            onClick={() => parts.length < mostInLayout.parts && change([...parts, newPart()], text.partAdded)}
          >
            <Icon name="plus" />
            {text.addPart}
          </button>
        </div>
        <p className="visually-hidden" aria-live="polite">
          {said}
        </p>
        <div role="alert">
          {(status === 'failed' || status === 'empty') && (
            <p className="notice notice--problem">
              {status === 'failed' ? messages.settings.failed : text.empty}
            </p>
          )}
        </div>
        <div className="passing__do">
          {layout && (
            <button
              type="button"
              className="link-button arranging__reset"
              onClick={() => void save([])}
              aria-disabled={status === 'saving' || undefined}
            >
              {text.reset}
            </button>
          )}
          <Link className="button" to={summary}>
            {messages.confirm.cancel}
          </Link>
          <button
            type="button"
            className="button button--primary"
            aria-disabled={status === 'saving' || undefined}
            onClick={() => void save(parts)}
          >
            {text.save}
          </button>
        </div>
      </div>
      {adding && (
        <ChartsDialog
          form={form}
          parts={parts}
          adding={adding}
          onAdd={(charts) => {
            change(withCharts(parts, adding, charts), text.added(charts.length))
            setAdding(undefined)
          }}
          onClose={() => setAdding(undefined)}
        />
      )}
      {blocker.state === 'blocked' && (
        <Confirm
          title={messages.deliveries.one.leaving.title}
          detail={text.leaving}
          action={messages.deliveries.one.leaving.action}
          startsAtCancel
          onConfirm={async () => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </main>
  )
}

/** What is asked by the question, or what is said of all that arrives. */
function nameOf(form: Form, chart: SummaryChart): string {
  // Of some requests, what is drawn is also when they have been resolved.
  if (chart.about === 'arrivals' && form.request) return messages.results.progress.title
  if (chart.about) return text.about[chart.about].name
  return questionsOf(form.pages).find(({ id }) => id === chart.question)!.label
}

/** Where a chart is, after moving it. */
function placeOf(parts: DraftPart[], { key }: DraftChart, form: Form): string {
  const index = parts.findIndex(({ charts }) => charts.some((chart) => chart.key === key))
  const { charts } = parts[index]!
  const place = charts.findIndex((chart) => chart.key === key)
  return text.moved(nameOf(form, charts[place]!), place + 1, charts.length, index + 1)
}

interface PartProps {
  part: DraftPart
  number: number
  total: number
  form: Form
  onRename: (title: string) => void
  onMove: (step: -1 | 1) => void
  onRemove: () => void
  onAdd: () => void
  onCompare: (chart: DraftChart, by: string) => void
  onMoveChart: (chart: DraftChart, step: -1 | 1) => void
  canMoveChart: (chart: DraftChart, step: -1 | 1) => boolean
  onRemoveChart: (chart: DraftChart) => void
}

function PartEditor({ part, number, total, form, ...on }: PartProps) {
  const { key, title, charts } = part
  const id = `part-${key}`
  const add = useRef<HTMLButtonElement>(null)
  const common = { id: `${id}-title`, label: text.partTitle, help: text.partTitleHelp }
  const isFull = charts.length >= mostInLayout.charts
  return (
    <section className="block" aria-labelledby={id}>
      <div className="block__bar arranging__bar">
        <h3 className="block__title" id={id}>
          {text.part(number)}
        </h3>
        {total > 1 && (
          <>
            <IconButton
              icon="up"
              label={text.up}
              longLabel={text.upPart(number)}
              isDisabled={number === 1}
              onPress={() => on.onMove(-1)}
            />
            <IconButton
              icon="down"
              label={text.down}
              longLabel={text.downPart(number)}
              isDisabled={number === total}
              onPress={() => on.onMove(1)}
            />
            <IconButton
              icon="remove"
              label={text.remove}
              longLabel={text.removePart(number)}
              onPress={on.onRemove}
            />
          </>
        )}
      </div>
      <div className="props">
        <Property {...common}>
          <input
            {...described(common)}
            className="input"
            type="text"
            maxLength={mostInLayout.title}
            autoComplete="off"
            value={title}
            onChange={({ target }) => on.onRename(target.value)}
          />
        </Property>
        {charts.length > 0 && (
          <ol className="arranging">
            {charts.map((chart) => (
              <ChartRow
                key={chart.key}
                chart={chart}
                form={form}
                onCompare={(by) => on.onCompare(chart, by)}
                onMove={(step) => on.onMoveChart(chart, step)}
                canMove={(step) => on.canMoveChart(chart, step)}
                onRemove={() => {
                  on.onRemoveChart(chart)
                  add.current!.focus()
                }}
              />
            ))}
          </ol>
        )}
        <button
          type="button"
          ref={add}
          className="button after__add"
          aria-haspopup="dialog"
          aria-disabled={isFull || undefined}
          onClick={() => !isFull && on.onAdd()}
        >
          <Icon name="plus" />
          {text.add}
          <span className="visually-hidden">{text.toPart(number)}</span>
        </button>
        {isFull && <p className="prop__help">{text.full(mostInLayout.charts)}</p>}
      </div>
    </section>
  )
}

interface RowProps {
  chart: DraftChart
  form: Form
  onCompare: (by: string) => void
  onMove: (step: -1 | 1) => void
  canMove: (step: -1 | 1) => boolean
  onRemove: () => void
}

function ChartRow({ chart, form, onCompare, onMove, canMove, onRemove }: RowProps) {
  const name = nameOf(form, chart)
  const groups = groupsFor(form, chart)
  return (
    <li>
      <p className="arranging__name">{name}</p>
      {groups.length > 0 && (
        <label className="arranging__by">
          <span>
            {text.by}
            <span className="visually-hidden">{text.of(name)}</span>
          </span>
          <select className="input" value={chart.by ?? ''} onChange={({ target }) => onCompare(target.value)}>
            <option value="">{messages.results.compare.none}</option>
            {groups.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="arranging__do">
        <IconButton
          icon="up"
          label={text.up}
          longLabel={`${text.up}${text.of(name)}`}
          isDisabled={!canMove(-1)}
          onPress={() => onMove(-1)}
        />
        <IconButton
          icon="down"
          label={text.down}
          longLabel={`${text.down}${text.of(name)}`}
          isDisabled={!canMove(1)}
          onPress={() => onMove(1)}
        />
        <IconButton
          icon="remove"
          label={text.remove}
          longLabel={`${text.remove}${text.of(name)}`}
          onPress={onRemove}
        />
      </div>
    </li>
  )
}

interface DialogProps {
  form: Form
  parts: DraftPart[]
  /** The part to which they go. */
  adding: string
  onAdd: (charts: SummaryChart[]) => void
  onClose: () => void
}

/** To add several at once. They are added in the order in which they are in the list. */
function ChartsDialog({ form, parts, adding, onAdd, onClose }: DialogProps) {
  const [marked, setMarked] = useState<string[]>([])
  const [problem, setProblem] = useState<string>()
  const there = new Set(parts.flatMap(({ charts }) => charts.map(nameIn)))
  const room = mostInLayout.charts - parts.find(({ key }) => key === adding)!.charts.length
  const offered: SummaryChart[] = [
    ...aboutIn(form).map((about) => ({ about })),
    ...questionsOf(form.pages).map(({ id }) => ({ question: id })),
  ]
  const names = offered.map(nameIn)
  const add = async () => {
    const chosen = names.filter((name) => marked.includes(name))
    if (chosen.length === 0) return setProblem(text.chooseOne)
    if (chosen.length > room) return setProblem(text.full(mostInLayout.charts))
    onAdd(chosen.map(chartOf))
  }
  return (
    <Confirm title={text.choose} action={text.addThem} isForm onConfirm={add} onClose={onClose}>
      <PickList
        label={text.choose}
        items={offered.map((chart) => ({
          id: nameIn(chart),
          name: nameOf(form, chart),
          description: there.has(nameIn(chart))
            ? text.alreadyThere(groupsFor(form, chart).length > 0)
            : undefined,
        }))}
        marked={marked}
        onChange={(next) => {
          setMarked(next)
          setProblem(undefined)
        }}
        find={{ label: text.search, none: text.noneFound }}
        problem={problem}
      />
    </Confirm>
  )
}
