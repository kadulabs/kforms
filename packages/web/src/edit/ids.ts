/** The identifiers in the page of what can have the focus. */
export const ids = {
  outline: (part: string) => `outline-${part}`,
  pick: (part: string) => `pick-${part}`,
  form: 'edited-form',
  properties: 'properties',
  /** The one that is written first. */
  firstProperty: 'property-first',
  condition: 'condition',
  imageText: 'image-alt',
  logoText: 'logo-says',
  videoAddress: 'video-url',
  videoTitle: 'video-title',
  translation: (key: string) => `translation-${key}`,
  end: 'end',
  jump: (answer: string) => `jump-${answer}`,
  row: (row: string) => `edited-row-${row}`,
  option: (option: string) => `edited-option-${option}`,
  /** The description of an option, and what is seen in its image. */
  moreOf: (option: string) => `${option}-more`,
  imageOf: (option: string) => `${option}-alt`,
}
