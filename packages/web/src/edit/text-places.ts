import { type Form, findPart, partOfPlace } from '@kaduforms/core'
import { placeOfLanguage, placeOfLetter, theLook, theRequest } from './history.ts'
import { ids } from './ids.ts'
import { hasLimits } from './limits.ts'

/** Where a text is written in the editor: what has to be chosen, and the identifier in the page of its field. */
export interface FieldPlace {
  part: string | undefined
  field: string
}

const ofPart: Record<string, string> = {
  title: ids.firstProperty,
  label: ids.firstProperty,
  help: 'help',
  moreHelp: ids.moreHelp,
  description: 'description',
  message: 'message',
  rowName: 'row-name',
  lowLabel: 'low-label',
  highLabel: 'high-label',
  'image.alt': ids.imageText,
  'video.title': ids.videoTitle,
  'video.transcript': 'video-transcript',
  'answerKey.explanation': ids.explanation,
  'answerKey.guide': ids.guide,
}
const ofForm: Record<string, string> = { title: ids.firstProperty, description: 'description' }

/** `place` is as `core` says it: such as `people.help`, or `en/people.help`. */
export function fieldOf(place: string): FieldPlace {
  if (place.includes('/')) {
    const [language, key] = place.split('/') as [string, string]
    return { part: placeOfLanguage(language), field: ids.translation(key) }
  }
  if (place.startsWith('look.'))
    return { part: theLook, field: place === 'look.logo.alt' ? ids.logoText : ids.imageText }
  const [, state, ofState] = /^requestStates\.([^.]+)\.(.+)$/.exec(place) ?? []
  if (state) {
    const field = ids.state(state)
    return { part: theRequest, field: ofState === 'meaning' ? ids.moreOf(field) : field }
  }
  const [, letter, ofLetter] = /^letters\.([^.]+)\.(.+)$/.exec(place) ?? []
  if (letter)
    return { part: placeOfLetter(letter), field: ofLetter === 'text' ? ids.letterText : ids.letterTitle }
  const part = partOfPlace(place)
  if (!part) return { part, field: ofForm[place] ?? `form-${place}` }
  const name = place.slice(part.length + 1)
  const [, said] = /^answerKey\.messages\.(.+)$/.exec(name) ?? []
  if (said) return { part, field: ids.said(said) }
  const [, column, inColumn] = /^columns\.([^.]+)\.(.+)$/.exec(name) ?? []
  if (column) {
    const [, option] = /^options\.([^.]+)\./.exec(inColumn!) ?? []
    const field = ids.column(column)
    return { part, field: option ? ids.option(option) : inColumn === 'unit' ? ids.unitOf(field) : field }
  }
  const [, dayOff] = /^daysOff\.([^.]+)\.label$/.exec(name) ?? []
  if (dayOff) return { part, field: ids.dayOff(dayOff) }
  const [, document] = /^documents\.([^.]+)\.title$/.exec(name) ?? []
  if (document) return { part, field: ids.documentTitle(document) }
  const [, list, item, what] = /^(options|rows)\.([^.]+)\.(.+)$/.exec(name) ?? []
  if (!item) return { part, field: ofPart[name] ?? name }
  if (list === 'rows') return { part, field: ids.row(item) }
  const field = ids.option(item)
  return {
    part,
    field: what === 'description' ? ids.moreOf(field) : what === 'image.alt' ? ids.imageOf(field) : field,
  }
}

/** Some fields are only there with some of the others: nobody could choose what goes in the ones that are not. */
export function hasField(form: Form, place: string): boolean {
  const { part } = findPart(form, partOfPlace(place) ?? '') ?? {}
  if (!part || !('type' in part) || place.includes('/')) return true
  if (place.endsWith('.message')) return hasLimits(part)
  if (place.startsWith(`${part.id}.answerKey.`)) return Boolean(form.quiz)
  const isOptionImage = place.includes('.options.') && place.endsWith('.image.alt')
  return !(isOptionImage && 'dropdown' in part && part.dropdown)
}
