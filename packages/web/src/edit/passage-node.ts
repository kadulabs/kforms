import type { Condition, Passage } from '@kaduforms/core'
import {
  $caretFromPoint,
  $getCollapsedCaretRange,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelectionFromCaretRange,
  $splitAtPointCaretNext,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type RangeSelection,
  type SerializedElementNode,
  type SerializedPartial,
  type Spread,
} from 'lexical'

/** How its condition is read before it: «Sólo si País es Otro». */
export interface SaidPassage {
  said: string
  /** It is half done, or of a question that is not there any more. */
  isWrong: boolean
}
export type SayPassage = (showIf: Condition | undefined) => SaidPassage

type Own = { passage: string; showIf?: Condition } & SaidPassage
type Serialized = Spread<Own, SerializedElementNode>

/**
 * What of a line is only written with a condition. In several lines there is one in each, with the same identifier. What is
 * written at its edges is not of it, as with a link: nobody has to find out how to get out of it.
 */
export class PassageNode extends ElementNode {
  /** The identifier, and its condition if it is known. */
  passage: string
  showIf: Condition | undefined
  said: string
  isWrong: boolean

  constructor(passage: string, showIf: Condition | undefined, { said, isWrong }: SaidPassage, key?: NodeKey) {
    super(key)
    this.passage = passage
    this.showIf = showIf
    this.said = said
    this.isWrong = isWrong
  }

  static override getType() {
    return 'passage'
  }

  static override clone(node: PassageNode) {
    return new PassageNode(node.passage, node.showIf, node, node.getKey())
  }

  static override importJSON(serialized: SerializedPartial<Serialized>) {
    const { passage = '', showIf, said = '', isWrong = false } = serialized
    return new PassageNode(passage, showIf, { said, isWrong })
  }

  override exportJSON(): Serialized {
    const { passage, showIf, said, isWrong } = this.getLatest()
    return { ...super.exportJSON(), type: 'passage', passage, ...(showIf && { showIf }), said, isWrong }
  }

  override createDOM() {
    const box = document.createElement('span')
    this.dress(box)
    return box
  }

  override updateDOM(_before: this, box: HTMLElement) {
    this.dress(box)
    return false
  }

  /** What its style writes before it. */
  private dress(box: HTMLElement) {
    box.className = `passage${this.isWrong ? ' passage--wrong' : ''}`
    box.dataset['when'] = this.said
  }

  setCondition(showIf: Condition | undefined, { said, isWrong }: SaidPassage) {
    Object.assign(this.getWritable(), { showIf, said, isWrong })
  }

  another() {
    const { passage, showIf } = this.getLatest()
    return new PassageNode(passage, showIf, this.getLatest())
  }

  override isInline(): true {
    return true
  }

  override canBeEmpty(): false {
    return false
  }
  override canInsertTextBefore(): false {
    return false
  }
  override canInsertTextAfter(): false {
    return false
  }

  /** What is put in the middle of it, such as a datum, is also of it. Its line is divided with `$divideAtCursor`. */
  override insertNewAfter() {
    return null
  }
}

export const $isPassageNode = (node: LexicalNode | null | undefined): node is PassageNode =>
  node instanceof PassageNode

const $passageOf = (node: LexicalNode): PassageNode | undefined =>
  $isPassageNode(node) ? node : node.getParents().find($isPassageNode)

/** All the ones that there are, in order. */
export function $passages(inside: ElementNode = $getRoot()): PassageNode[] {
  return inside
    .getChildren()
    .flatMap((node) =>
      $isPassageNode(node) ? [node, ...$passages(node)] : $isElementNode(node) ? $passages(node) : [],
    )
}

/**
 * What is selected, without the lines nor what goes around it, and without what it only touches. A datum is one piece: it is
 * selected whole.
 */
function $selected(selection: RangeSelection, { isToDivide = false } = {}): LexicalNode[] {
  const ends = [selection.anchor, selection.focus]
  const [first, last] = (selection.isBackward() ? ends.toReversed() : ends).map(({ key, offset }) => ({
    key,
    offset,
  }))
  const parts = selection.getNodes().flatMap((node) => {
    if ($isElementNode(node)) return []
    const size = node.getTextContentSize()
    if (!$isTextNode(node)) return [{ node, from: 0, to: size, size }]
    const from = node.getKey() === first!.key ? first!.offset : 0
    const to = node.getKey() === last!.key ? last!.offset : size
    return from === to ? [] : [{ node, from, to, size }]
  })
  return parts.map(({ node, from, to, size }) => {
    if (!isToDivide || !$isTextNode(node) || node.isToken() || (from === 0 && to === size)) return node
    return node.splitText(from, to)[from === 0 ? 0 : 1]!
  })
}

/** The one of all that is selected, or of where it would be written. */
export function $chosenPassage(): PassageNode | undefined {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return undefined
  if (selection.isCollapsed()) return $passageOf(selection.anchor.getNode())
  const [first, ...others] = $selected(selection).map($passageOf)
  return first && others.every((each) => each?.passage === first.passage) ? first : undefined
}

/** The only one that there is in what is selected, that also has something else: it can be made longer. */
export function $touchedPassage(): PassageNode | undefined {
  const selection = $getSelection()
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return undefined
  const [first, ...others] = $selected(selection)
    .map($passageOf)
    .filter((each) => each !== undefined)
  return others.every(({ passage }) => passage === first?.passage) ? first : undefined
}

/** What would be a passage: what is selected or, without anything selected, the whole line. */
function $chosenLeaves({ isToDivide }: { isToDivide: boolean }): LexicalNode[] {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return []
  if (!selection.isCollapsed()) return $selected(selection, { isToDivide })
  const node = selection.anchor.getNode()
  const line = [node, ...node.getParents()].find((each) => $isElementNode(each) && !each.isInline())
  return $isElementNode(line) ? $leavesIn(line) : []
}
const $leavesIn = (inside: ElementNode): LexicalNode[] =>
  inside.getChildren().flatMap((node) => ($isElementNode(node) ? $leavesIn(node) : [node]))

/** Whether there is anything to put a condition to. */
export const $canBePassage = (): boolean =>
  $chosenLeaves({ isToDivide: false }).some((node) => node.getTextContent().trim() !== '')

/** With the link that it is in: half a link cannot be pressed. */
function $withLink(leaf: LexicalNode): LexicalNode {
  const parent = leaf.getParent()
  return parent?.isInline() && !$isPassageNode(parent) ? $withLink(parent) : leaf
}

/** Out of the passage that it is in, that is then in two if there is something after it. */
function $takeOut(node: LexicalNode): void {
  const before = node.getParent()
  if (!$isPassageNode(before)) return
  const after = node.getNextSiblings()
  before.insertAfter(node)
  if (after.length > 0) {
    const rest = before.another()
    node.insertAfter(rest)
    rest.append(...after)
  }
  if (before.isEmpty()) before.remove()
}

/** What is chosen is only written with this condition, whatever it had. */
export function $putPassage({ id, showIf }: Passage, said: SaidPassage): void {
  const chosen = new Set($chosenLeaves({ isToDivide: true }).map($withLink))
  let open: PassageNode | undefined
  for (const node of chosen) {
    $takeOut(node)
    if (!open || !node.getPreviousSibling()?.is(open)) {
      open = new PassageNode(id, showIf, said)
      node.insertBefore(open)
    }
    open.append(node)
  }
}

/** What is selected of it is always written. Without anything selected, all of it. */
export function $removePassage(): void {
  const chosen = $chosenPassage()
  const selection = $getSelection()
  if (!chosen || !$isRangeSelection(selection)) return
  if (!selection.isCollapsed())
    for (const node of new Set($chosenLeaves({ isToDivide: true }).map($withLink))) $takeOut(node)
  else for (const each of $passages().filter(({ passage }) => passage === chosen.passage)) $unwrap(each)
}

export function $unwrap(passage: PassageNode): void {
  for (const each of passage.getChildren()) passage.insertBefore(each)
  passage.remove()
}

/** Before its line is divided, so that what goes to the next one is also of it. */
export function $divideAtCursor(): void {
  const before = $getSelection()
  if (!$isRangeSelection(before) || !$chosenPassage()) return
  if (!before.isCollapsed()) before.removeText()
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return
  let caret = $caretFromPoint(selection.anchor, 'next')
  while ($passageOf(caret.getParentAtCaret()!)) {
    const next = $splitAtPointCaretNext(caret)
    if (!next) return
    caret = next
  }
  $setSelectionFromCaretRange($getCollapsedCaretRange(caret))
}
