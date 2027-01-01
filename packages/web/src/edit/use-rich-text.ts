import { type DatumWay, linkOf, type Mark, type Passage, tidyMarks } from '@kaduforms/core'
import { createEmptyHistoryState, registerHistory } from '@lexical/history'
import { LinkNode } from '@lexical/link'
import { $isListItemNode, ListItemNode, ListNode, registerList } from '@lexical/list'
import { registerRichText } from '@lexical/rich-text'
import { $trimTextContentFromAnchor } from '@lexical/selection'
import {
  $createNodeSelection,
  $createParagraphNode,
  $getNearestNodeFromDOMNode,
  $onUpdate,
  CLICK_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  $createTextNode,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_HIGH,
  createEditor,
  INSERT_PARAGRAPH_COMMAND,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  mergeRegister,
  PASTE_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  RootNode,
  TEXT_TYPE_TO_FORMAT,
  TextNode,
} from 'lexical'
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { $chosenDatum, $createGap, $isDatumNode, $piecesOf, DatumNode } from './datum-node.ts'
import { $chosenFormula, $isFormulaNode, FormulaNode } from './formula-node.ts'
import {
  $chosenPassage,
  $divideAtCursor,
  $isPassageNode,
  $passages,
  $unwrap,
  PassageNode,
  type SaidPassage,
} from './passage-node.ts'
import { $lookOf, $read, $write, type FieldData, styleOf, usedPassages, type Written } from './rich-nodes.ts'

/** `long` can have several lines and lists; `line`, only one line; `option` is also pressed, so it has no links. */
export type RichKind = 'long' | 'line' | 'option'

interface Options {
  kind: RichKind
  text: string
  marks: Mark[] | undefined
  /** The conditions of what is only written for some submissions. */
  passages: Passage[] | undefined
  /** How many characters it can have. */
  most: number
  onChange: (written: Written) => void
  onEnter?: (() => void) | undefined
  /** Several lines, in a field where they do not fit. It says whether it knows what to do with them. */
  onPasteLines?: ((text: string) => boolean) | undefined
  /** If there can be data of each submission in it. */
  data?: FieldData | undefined
  /** The formula that is chosen has to be changed. */
  onFormula: () => void
  /** A datum has been pressed: how it is written can be changed. */
  onDatum: () => void
}

/** A field that shows what is written in it as it will be seen. */
export function useRichText({
  kind,
  text,
  marks,
  passages,
  most,
  onChange,
  onEnter,
  onPasteLines,
  data,
  onFormula,
  onDatum,
}: Options) {
  const field = useRef<HTMLDivElement>(null)
  const [editor] = useState(() =>
    createEditor({
      namespace: 'kaduforms',
      nodes: [LinkNode, ListNode, ListItemNode, FormulaNode, DatumNode, PassageNode],
      onError(error) {
        throw error
      },
    }),
  )
  /** What the form and the field have, as far as is known. */
  const last = useRef<Written>(undefined)
  const change = useEffectEvent(onChange)
  const enter = useEffectEvent(() => onEnter?.())
  const $pieces = useEffectEvent((written: string, as?: DatumWay) => data && $piecesOf(written, data, as))
  const $put = useEffectEvent((next: Written) => $write(next, data))
  const say = useEffectEvent((node: PassageNode) => data?.say(node.showIf))
  const openFormula = useEffectEvent(onFormula)
  const openDatum = useEffectEvent(onDatum)
  const pasteLines = useEffectEvent((pasted: string) => onPasteLines?.(pasted) ?? false)

  // The page is the last thing that it has: with it, each change would measure the whole page, and there can be hundreds of fields.
  useLayoutEffect(
    () =>
      mergeRegister(
        registerRichText(editor),
        registerHistory(editor, createEmptyHistoryState(), 500),
        registerList(editor),
        ...formulasArePressed(editor, openFormula),
        ...(kind === 'long' ? [] : keepInOneLine(editor, enter, pasteLines)),
        ...onlyWhatIsKept(editor, kind),
        ...dataArePieces(editor, $pieces, openDatum),
        ...passagesAreKept(editor, say),
        keepShort(editor, most),
        // It would take the focus away from here, and who uses the keyboard would have to come back.
        editor.registerCommand(KEY_ESCAPE_COMMAND, () => true, COMMAND_PRIORITY_HIGH),
        editor.registerUpdateListener(({ editorState, dirtyElements, dirtyLeaves }) => {
          if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return
          const written = editorState.read($read)
          if (isSame(written, last.current)) return
          last.current = written
          change(written)
        }),
      ),
    [editor, kind, most],
  )

  // It has changed from outside, such as when it is undone.
  useLayoutEffect(() => {
    const tidy = tidyMarks(text, marks)
    const next = { text, marks: tidy, passages: usedPassages(tidy, passages) }
    if (isSame(next, last.current)) return
    last.current = next
    editor.update(
      () => {
        $setSelection(null)
        $put(next)
      },
      { discrete: true },
    )
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined)
  }, [editor, text, marks, passages])

  useLayoutEffect(() => {
    editor.setRootElement(field.current)
    return () => editor.setRootElement(null)
  }, [editor])

  return { field, editor }
}

const isSame = (one: Written, other: Written | undefined) =>
  one.text === other?.text &&
  JSON.stringify([one.marks, one.passages]) === JSON.stringify([other.marks, other.passages])

/** Whatever comes, also if it is dropped or it comes from another program. */
const keepInOneLine = (
  editor: LexicalEditor,
  onEnter: () => void,
  onPasteLines: (text: string) => boolean,
) => [
  editor.registerCommand(
    KEY_ENTER_COMMAND,
    (event) => {
      event?.preventDefault()
      onEnter()
      return true
    },
    COMMAND_PRIORITY_HIGH,
  ),
  editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const pasted = 'clipboardData' in event ? event.clipboardData?.getData('text/plain') : undefined
      if (!pasted || !/\S\s*[\r\n]+\s*\S/.test(pasted) || !onPasteLines(pasted)) return false
      event.preventDefault()
      return true
    },
    COMMAND_PRIORITY_HIGH,
  ),
  editor.registerNodeTransform(RootNode, (root) => {
    const blocks = root.getChildren()
    if (blocks.length <= 1 && !blocks.some((block) => block instanceof ListNode)) return
    const inside = blocks.filter($isElementNode).map($textsIn)
    const line = $createParagraphNode()
    for (const texts of inside.filter((each) => each.length > 0))
      line.append(...(line.isEmpty() ? [] : [$createTextNode(' ')]), ...texts)
    root.clear().append(line)
    line.selectEnd()
  }),
]

/** With its links. What is around them, such as a list, is left out. */
const $textsIn = (block: ElementNode): LexicalNode[] =>
  block
    .getChildren()
    .flatMap((node) => ($isElementNode(node) && !(node instanceof LinkNode) ? $textsIn(node) : [node]))

/** With the mouse, or with Enter once the arrows have arrived at one. */
const formulasArePressed = (editor: LexicalEditor, onPress: () => void) => [
  editor.registerCommand(
    CLICK_COMMAND,
    ({ target }) => {
      const node = target instanceof Node ? $getNearestNodeFromDOMNode(target) : null
      if (!$isFormulaNode(node)) return false
      const chosen = $createNodeSelection()
      chosen.add(node.getKey())
      $setSelection(chosen)
      $onUpdate(onPress)
      return true
    },
    COMMAND_PRIORITY_HIGH,
  ),
  editor.registerCommand(
    KEY_ENTER_COMMAND,
    (event) => {
      if (!$chosenFormula()) return false
      event?.preventDefault()
      onPress()
      return true
    },
    COMMAND_PRIORITY_CRITICAL,
  ),
  showChosen(editor, 'formula--chosen', $chosenFormula),
]

/** So that it is known of which one is what the buttons do. */
const showChosen = (editor: LexicalEditor, name: string, $find: () => LexicalNode | undefined) =>
  editor.registerUpdateListener(({ editorState }) => {
    const chosen = editorState.read($find)?.getKey()
    const root = editor.getRootElement()
    for (const each of root?.querySelectorAll(`.${name}`) ?? []) each.classList.remove(name)
    if (chosen) editor.getElementByKey(chosen)?.classList.add(name)
  })

/** What comes from another program can have many other things, that would be seen here and not in the form. */
const onlyWhatIsKept = (editor: LexicalEditor, kind: RichKind) => [
  // A list inside another one goes on with it.
  editor.registerNodeTransform(ListNode, (list) => {
    const item = list.getParent()
    if (!$isListItemNode(item)) return
    for (const each of list.getChildren().toReversed()) item.insertAfter(each)
    if (item.getChildrenSize() === 1) item.remove()
    else list.remove()
  }),
  editor.registerNodeTransform(LinkNode, (link) => {
    if (kind !== 'option' && linkOf(link.getURL()) === link.getURL()) return
    for (const each of link.getChildren()) link.insertBefore(each)
    link.remove()
  }),
  editor.registerNodeTransform(FormulaNode, (node) => {
    const { ownLine, ...formula } = node.getFormula()
    if (kind === 'option' && ownLine) node.replace(new FormulaNode(formula))
  }),
  editor.registerNodeTransform(TextNode, (node) => {
    const { ink, size, ...formats } = $lookOf(node)
    const style = styleOf({ ink, ...(kind !== 'option' && { size }) })
    if (node.getStyle() !== style) node.setStyle(style)
    const kept = (['bold', 'italic', 'underline'] as const).filter((each) => formats[each])
    const format = kept.reduce((all, each) => all | TEXT_TYPE_TO_FORMAT[each]!, 0)
    if (node.getFormat() !== format) node.setFormat(format)
  }),
]

/** What is written between braces, or pasted, is at once what it will be when it is read again. */
const dataArePieces = (
  editor: LexicalEditor,
  $pieces: (written: string, as?: DatumWay) => TextNode[] | undefined,
  onPress: () => void,
) => [
  editor.registerCommand(
    CLICK_COMMAND,
    ({ target }) => {
      const node = target instanceof Node ? $getNearestNodeFromDOMNode(target) : null
      if (!$isDatumNode(node)) return false
      node.selectEnd()
      $onUpdate(onPress)
      return true
    },
    COMMAND_PRIORITY_HIGH,
  ),
  showChosen(editor, 'datum--chosen', $chosenDatum),
  // It comes from another field, where it is called in another way, or this one cannot have any.
  editor.registerNodeTransform(DatumNode, (node) => {
    const name = node.getTextContent()
    const [known = $createTextNode(name)] = $pieces(node.datum, node.as) ?? []
    if ($isDatumNode(known) && known.getTextContent() === name) return
    node.replace(known.setFormat(node.getFormat()).setStyle(node.getStyle()))
  }),
  editor.registerNodeTransform(TextNode, (node) => {
    // A longer line to write on.
    const [more] = /^_+/.exec(node.getTextContent()) ?? []
    const before = node.getPreviousSibling()
    if (more && node.isSimpleText() && $isDatumNode(before) && before.datum.endsWith('_')) {
      const longer = $createGap(before.datum + more)
      before.replace(longer.setFormat(before.getFormat()).setStyle(before.getStyle()))
      node.setTextContent(node.getTextContent().slice(more.length))
      if (node.getTextContent() === '') {
        node.remove()
        longer.selectEnd()
      }
      return
    }
    const nodes = node.isSimpleText() ? $pieces(node.getTextContent()) : undefined
    if (!nodes) return
    for (const each of nodes) {
      each.setFormat(node.getFormat()).setStyle(node.getStyle())
      node.insertBefore(each)
    }
    const isHere = node.isSelected()
    node.remove()
    if (isHere) nodes.at(-1)!.selectEnd()
  }),
]

/** In a field where there cannot be any, it is only a text. And there are none inside others. */
const passagesAreKept = (editor: LexicalEditor, say: (node: PassageNode) => SaidPassage | undefined) => [
  editor.registerNodeTransform(PassageNode, (node) => {
    const said = say(node)
    if (!said || node.getParents().some((each) => each instanceof PassageNode)) return $unwrap(node)
    // It comes from another field, where its questions were other ones.
    if (said.said !== node.said || said.isWrong !== node.isWrong) node.setCondition(node.showIf, said)
    // Two lines that are now one.
    const next = node.getNextSibling()
    if (!$isPassageNode(next) || next.passage !== node.passage) return
    node.append(...next.getChildren())
    next.remove()
  }),
  editor.registerCommand(
    INSERT_PARAGRAPH_COMMAND,
    () => {
      $divideAtCursor()
      return false
    },
    COMMAND_PRIORITY_HIGH,
  ),
  editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      if ('clipboardData' in event && event.clipboardData?.getData('text/plain').includes('\n'))
        $divideAtCursor()
      return false
    },
    COMMAND_PRIORITY_HIGH,
  ),
  editor.registerUpdateListener(({ editorState }) => {
    const chosen = editorState.read(() => {
      const passage = $chosenPassage()?.passage
      return $passages().flatMap((each) => (each.passage === passage ? [each.getKey()] : []))
    })
    for (const each of editor.getRootElement()?.querySelectorAll('.passage--chosen') ?? [])
      each.classList.remove('passage--chosen')
    for (const key of chosen) editor.getElementByKey(key)?.classList.add('passage--chosen')
  }),
]

/** What does not fit is not written, as in the other fields. */
const keepShort = (editor: LexicalEditor, most: number) =>
  editor.registerNodeTransform(RootNode, () => {
    const selection = $getSelection()
    const extra = $read().text.length - most
    if (extra > 0 && $isRangeSelection(selection) && selection.isCollapsed())
      $trimTextContentFromAnchor(editor, selection.anchor, extra)
  })
