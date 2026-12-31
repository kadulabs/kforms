import { linkOf, type Mark, tidyMarks } from '@kforms/core'
import { createEmptyHistoryState, registerHistory } from '@lexical/history'
import { LinkNode } from '@lexical/link'
import { $isListItemNode, ListItemNode, ListNode, registerList } from '@lexical/list'
import { registerRichText } from '@lexical/rich-text'
import { $trimTextContentFromAnchor } from '@lexical/selection'
import {
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  CLEAR_HISTORY_COMMAND,
  COMMAND_PRIORITY_HIGH,
  createEditor,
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
import { $lookOf, $read, $write, styleOf, type Written } from './rich-nodes.ts'

/** `long` can have several lines and lists; `line`, only one line; `option` is also pressed, so it has no links. */
export type RichKind = 'long' | 'line' | 'option'

interface Options {
  kind: RichKind
  text: string
  marks: Mark[] | undefined
  /** How many characters it can have. */
  most: number
  onChange: (written: Written) => void
  onEnter?: (() => void) | undefined
  /** Several lines, in a field where they do not fit. It says whether it knows what to do with them. */
  onPasteLines?: ((text: string) => boolean) | undefined
}

/** A field that shows what is written in it as it will be seen. */
export function useRichText({ kind, text, marks, most, onChange, onEnter, onPasteLines }: Options) {
  const field = useRef<HTMLDivElement>(null)
  const [editor] = useState(() =>
    createEditor({
      namespace: 'kforms',
      nodes: [LinkNode, ListNode, ListItemNode],
      onError(error) {
        throw error
      },
    }),
  )
  /** What the form and the field have, as far as is known. */
  const last = useRef<Written>(undefined)
  const change = useEffectEvent(onChange)
  const enter = useEffectEvent(() => onEnter?.())
  const pasteLines = useEffectEvent((pasted: string) => onPasteLines?.(pasted) ?? false)

  // The page is the last thing that it has: with it, each change would measure the whole page, and there can be hundreds of fields.
  useLayoutEffect(
    () =>
      mergeRegister(
        registerRichText(editor),
        registerHistory(editor, createEmptyHistoryState(), 500),
        registerList(editor),
        ...(kind === 'long' ? [] : keepInOneLine(editor, enter, pasteLines)),
        ...onlyWhatIsKept(editor, kind),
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
    const next = { text, marks: tidyMarks(text, marks) }
    if (isSame(next, last.current)) return
    last.current = next
    editor.update(
      () => {
        $setSelection(null)
        $write(next)
      },
      { discrete: true },
    )
    editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined)
  }, [editor, text, marks])

  useLayoutEffect(() => {
    editor.setRootElement(field.current)
    return () => editor.setRootElement(null)
  }, [editor])

  return { field, editor }
}

const isSame = (one: Written, other: Written | undefined) =>
  one.text === other?.text && JSON.stringify(one.marks) === JSON.stringify(other.marks)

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
  editor.registerNodeTransform(TextNode, (node) => {
    const { ink, size, ...formats } = $lookOf(node)
    const style = styleOf({ ink, ...(kind !== 'option' && { size }) })
    if (node.getStyle() !== style) node.setStyle(style)
    const kept = (['bold', 'italic', 'underline'] as const).filter((each) => formats[each])
    const format = kept.reduce((all, each) => all | TEXT_TYPE_TO_FORMAT[each]!, 0)
    if (node.getFormat() !== format) node.setFormat(format)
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
