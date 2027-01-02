import {
  compareForms,
  type Form,
  pointsOf,
  type Question,
  type QuestionComparison,
  requiredIfOf,
} from '@kaduforms/core'
import { messages } from '../messages.ts'

const text = messages.publish.changes

export interface Change {
  /** Different in each one of the list. */
  id: string
  kind: string
  /** What it is about: usually, a question. */
  name: string
  detail: string
}

/** What will be different when `after` takes the place of `before`, for who writes it. */
export function changesOf(before: Form, after: Form, submissions: number): Change[] {
  const { added, removed, changed, different } = compareForms(before, after)
  const hasSome = submissions > 0
  return [
    ...added.map((question) => ({
      id: question.id,
      kind: text.added,
      name: nameOf(question),
      detail: hasSome ? text.addedDetail : '',
    })),
    ...changed.map((comparison) => ({
      id: comparison.after.id,
      kind: text.changed,
      name: nameOf(comparison.after),
      detail: `${detailsOf(comparison).join('; ')}.`,
    })),
    ...removed.map((question) => ({
      id: question.id,
      kind: text.removed,
      name: `${nameOf(question)}${hasSome ? '.' : ''}`,
      detail: hasSome ? text.removedDetail : '',
    })),
    ...different.map((what) => ({
      id: what,
      kind: text.changed,
      name: what === 'quiz' || what === 'request' ? text[what](after[what] ?? false) : text.outside[what],
      detail: '',
    })),
  ]
}

const nameOf = ({ label }: Question) => `«${label}»`

function detailsOf({ before, after, addedOptions, removedOptions, different }: QuestionComparison) {
  const options = [
    { list: addedOptions, say: text.options.added },
    { list: removedOptions, say: text.options.removed },
  ]
  return [
    ...(different.includes('label') ? [text.label(before.label)] : []),
    ...options.flatMap(({ list, say }) => (list.length > 0 ? [say(list.length, list[0]!.label)] : [])),
    ...(different.includes('options') ? [text.options.other] : []),
    ...(different.includes('offered') ? [text.options.offered] : []),
    ...(different.includes('columns') ? [text.columns] : []),
    ...(different.includes('required')
      ? [requiredIfOf(after) ? text.requiredIf : after.required ? text.required : text.notRequired]
      : []),
    ...(different.includes('help')
      ? [after.type === 'consent' && before.help !== after.help ? text.toAccept : text.help]
      : []),
    ...(different.includes('format') ? [text.format] : []),
    ...(different.includes('image') ? [text.image] : []),
    ...(different.includes('video') ? [text.video] : []),
    ...(different.includes('documents') ? [text.documents] : []),
    ...(different.includes('calculation') ? [text.calculation] : []),
    ...(different.includes('rest') ? [text.rest] : []),
    ...(different.includes('points') ? [text.points(pointsOf(after))] : []),
    ...(different.includes('key') ? [text.key] : []),
    ...(different.includes('branches') ? [text.branches] : []),
  ]
}
