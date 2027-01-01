import { type Datum, type DatumWay, piecesOf, writeDatum } from '@kaduforms/core'
import {
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type EditorConfig,
  type LexicalNode,
  type NodeKey,
  type SerializedTextNode,
  type Spread,
  TextNode,
} from 'lexical'
import { isRoom, withRoomApart } from './room.ts'

/** What the data that are in a letter are called, as the form writes them: `{centre}`. Nothing if there is no such datum. */
export type NameOfDatum = (written: string, as?: DatumWay) => string | undefined

type Serialized = Spread<{ datum: string; isGone: boolean; as?: DatumWay }, SerializedTextNode>

/**
 * Something that each submission says, in the field where a letter is written. Its name is seen, and it is one piece: it is chosen and
 * removed at once, and it can be in bold as any other text. It is also a gap in which one can go.
 */
export class DatumNode extends TextNode {
  /** `{centre}`. Of a gap, what is written: `____` or `[Name of the centre]`. */
  readonly datum: string
  readonly isGone: boolean
  /** How it is written. Another one takes its place when it changes. */
  readonly as: DatumWay | undefined

  constructor(name: string, datum: string, isGone: boolean, as?: DatumWay, key?: NodeKey) {
    super(name, key)
    this.datum = datum
    this.isGone = isGone
    this.as = as
  }

  static override getType() {
    return 'datum'
  }

  static override clone(node: DatumNode) {
    // oxlint-disable-next-line no-underscore-dangle -- It is how the library calls what a node keeps.
    return new DatumNode(node.__text, node.datum, node.isGone, node.as, node.__key)
  }

  static override importJSON(serialized: Serialized) {
    const { text, datum, isGone, as } = serialized
    return new DatumNode(text, datum, isGone, as).updateFromJSON(serialized)
  }

  override exportJSON(): Serialized {
    const { datum, isGone, as } = this
    return { ...super.exportJSON(), type: 'datum', datum, isGone, ...(as && { as }) }
  }

  override createDOM(config: EditorConfig) {
    const element = super.createDOM(config)
    element.classList.add('datum')
    if (this.isGone) element.classList.add('datum--gone')
    if (isRoom(this.datum)) element.classList.add('datum--gap')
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

/** All the gaps of the text, in order. */
export const $gaps = (): DatumNode[] =>
  $getRoot()
    .getAllTextNodes()
    .filter((node): node is DatumNode => $isDatumNode(node) && isRoom(node.datum))

/** The next one after what is selected, and after the last one, the first. */
export function $nextGap(): DatumNode | undefined {
  const gaps = $gaps()
  const selection = $getSelection()
  const here = $isRangeSelection(selection) ? selection.focus.getNode() : undefined
  return gaps.find((each) => here && !each.is(here) && here.isBefore(each)) ?? gaps[0]
}

/** The one that is selected, or that is just before the place where it would be written. */
export function $chosenDatum(): DatumNode | undefined {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return undefined
  const [datum, ...others] = selection.getNodes().filter($isDatumNode)
  if (datum) {
    const isAlone = selection.isCollapsed() || selection.getTextContent() === datum.getTextContent()
    return isAlone && others.length === 0 ? datum : undefined
  }
  if (!selection.isCollapsed()) return undefined
  const { offset } = selection.anchor
  const node = selection.anchor.getNode()
  const before = $isElementNode(node)
    ? node.getChildAtIndex(offset - 1)
    : offset === 0
      ? node.getPreviousSibling()
      : undefined
  return $isDatumNode(before) ? before : undefined
}

export function $createDatumNode(datum: Datum, { nameOf, gone }: DataNames, as?: DatumWay): DatumNode {
  const written = writeDatum(datum)
  const name = nameOf(written, as)
  return new DatumNode(name ?? gone, written, name === undefined, as).setMode('token')
}

/** What is needed to write the data of a field. */
export interface DataNames {
  nameOf: NameOfDatum
  /** What is seen in the place of one that there is not any more. */
  gone: string
}

/** The pieces of a text, each one with the look that it had. Nothing if it has neither data nor gaps. */
export function $piecesOf(text: string, names: DataNames, as?: DatumWay): TextNode[] | undefined {
  const pieces = piecesOf(text).flatMap<string | Datum>((piece) =>
    typeof piece === 'string' ? withRoomApart(piece) : [piece],
  )
  if (pieces.every((piece) => typeof piece === 'string' && !isRoom(piece))) return undefined
  return pieces.map((piece) =>
    typeof piece !== 'string'
      ? $createDatumNode(piece, names, as)
      : isRoom(piece)
        ? $createGap(piece)
        : $createTextNode(piece),
  )
}
export const $createGap = (written: string): DatumNode =>
  new DatumNode(written, written, false).setMode('token')
