import type { ConditionName } from '@kaduforms/core'

/** The identifiers in the page of what can have the focus. */
export const ids = {
  outline: (part: string) => `outline-${part}`,
  pick: (part: string) => `pick-${part}`,
  form: 'edited-form',
  properties: 'properties',
  /** The one that is written first. */
  firstProperty: 'property-first',
  /** What is asked of a question of before, by its place in the condition, and what the condition is for. */
  condition: (index = 0, name: ConditionName = 'showIf') =>
    `${name === 'showIf' ? 'condition' : 'required-if'}${index === 0 ? '' : `-${index}`}`,
  /** The one that is closed until who answers opens it. */
  moreHelp: 'more-help',
  /** The question that decides which options can be chosen. */
  optionsBy: 'options-by',
  /** How many people can choose each option, and only one of them. */
  places: 'places',
  placesOf: (option: string) => `places-${option}`,
  formula: 'formula',
  /** The one of a column of a table. */
  formulaOf: (column: string) => `${ids.column(column)}-formula`,
  addCondition: (name: ConditionName) => `${ids.condition(0, name)}-add`,
  imageText: 'image-alt',
  logoText: 'logo-says',
  videoAddress: 'video-url',
  videoTitle: 'video-title',
  /** What one of the documents to download is. */
  documentTitle: (document: string) => `document-${document}`,
  letterTitle: 'letter-title',
  letterText: 'letter-text',
  translation: (key: string) => `translation-${key}`,
  end: 'end',
  jump: (answer: string) => `jump-${answer}`,
  points: 'points',
  /** The points of the question that is chosen, in its properties. */
  worth: 'worth',
  pointsOf: (question: string) => `points-${question}`,
  /** What says which answer is the right one, and what is said to who chooses it. */
  right: 'right',
  way: (index: number) => (index === 0 ? 'right' : `right-${index}`),
  /** One of the texts that the answer begins with, ends with, or has in it. */
  patternText: (index: number) => (index === 0 ? 'pattern-text' : `pattern-text-${index}`),
  rightOption: (option: string) => `right-${option}`,
  said: (option: string) => `said-${option}`,
  explanation: 'explanation',
  guide: 'guide',
  row: (row: string) => `edited-row-${row}`,
  column: (column: string) => `edited-column-${column}`,
  option: (option: string) => `edited-option-${option}`,
  /** What one or several days without anything are for. */
  dayOff: (day: string) => `edited-day-off-${day}`,
  /** A state of a request, and what puts one in the place of the usual one. */
  state: (state: string) => `edited-state-${state}`,
  /** The ones for which is a question that the unit fills in. */
  forStates: 'for-states',
  ownState: (kind: string) => `own-state-${kind}`,
  /** The description of an option, and what is seen in its image. */
  moreOf: (option: string) => `${option}-more`,
  imageOf: (option: string) => `${option}-alt`,
  /** What the numbers of a column are of. */
  unitOf: (column: string) => `${column}-unit`,
}
