import { type Datum, piecesOf, writeDatum } from '@kaduforms/core'
import {
  $createTextNode,
  type EditorConfig,
  type LexicalNode,
  type NodeKey,
  type SerializedTextNode,
  type Spread,
  TextNode,
} from 'lexical'

/** What the data that are in a letter are called, as the form writes them: `{centre}`. Nothing if there is no such datum. */
export type NameOfDatum = (written: string) => string | undefined

type Serialized = Spread<{ datum: string; isGone: boolean }, SerializedTextNode>

/**
 * Something that each submission says, in the field where a letter is written. Its name is seen, and it is one piece: it is chosen and
 * removed at once, and it can be in bold as any other text.
 */
export class DatumNode extends TextNode {
  /** `{centre}`. */
  readonly datum: string
  readonly isGone: boolean

  constructor(name: string, datum: string, isGone: boolean, key?: NodeKey) {
    super(name, key)
    this.datum = datum
    this.isGone = isGone
  }

  static override getType() {
    return 'datum'
  }

  static override clone(node: DatumNode) {
    // oxlint-disable-next-line no-underscore-dangle -- It is how the library calls what a node keeps.
    return new DatumNode(node.__text, node.datum, node.isGone, node.__key)
  }

  static override importJSON(serialized: Serialized) {
    return new DatumNode(serialized.text, serialized.datum, serialized.isGone).updateFromJSON(serialized)
  }

  override exportJSON(): Serialized {
    return { ...super.exportJSON(), type: 'datum', datum: this.datum, isGone: this.isGone }
  }

  override createDOM(config: EditorConfig) {
    const element = super.createDOM(config)
    element.classList.add('datum')
    if (this.isGone) element.classList.add('datum--gone')
    element.spellcheck = false
    return element
  }

  /** What is written beside it is not of it. */
  override canInsertTextBefore() {
    return false
  }
  override canInsertTextAfter() {
    return false
  }
  override isTextEntity() {
    return true
  }
}

export const $isDatumNode = (node: LexicalNode | null | undefined): node is DatumNode =>
  node instanceof DatumNode

export function $createDatumNode(datum: Datum, { nameOf, gone }: DataNames): DatumNode {
  const written = writeDatum(datum)
  const name = nameOf(written)
  return new DatumNode(name ?? gone, written, name === undefined).setMode('token')
}

/** What is needed to write the data of a field. */
export interface DataNames {
  nameOf: NameOfDatum
  /** What is seen in the place of one that there is not any more. */
  gone: string
}

/** The pieces of a text, each one with the look that it had. Nothing if it has no data. */
export function $piecesOf(text: string, names: DataNames): TextNode[] | undefined {
  const pieces = piecesOf(text)
  if (pieces.every((piece) => typeof piece === 'string')) return undefined
  return pieces.map((piece) =>
    typeof piece === 'string' ? $createTextNode(piece) : $createDatumNode(piece, names),
  )
}
