import { type Datum, type DatumWay, type Ink, type Look, type Passage, piecesOf } from '@kaduforms/core'
import { $isLinkNode, $toggleLink, type LinkNode } from '@lexical/link'
import { $insertList, $isListNode, $removeList } from '@lexical/list'
import { $getSelectionStyleValueForProperty, $patchStyleText } from '@lexical/selection'
import {
  $findMatchingParent,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  $isTextNode,
  $onUpdate,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type RangeSelection,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical'
import { useMemo, useSyncExternalStore } from 'react'
import { $chosenDatum, $createDatumNode, $gaps, $nextGap, type DataNames } from './datum-node.ts'
import { $chosenFormula, type FormulaLook, FormulaNode } from './formula-node.ts'
import {
  $canBePassage,
  $chosenPassage,
  $passages,
  $putPassage,
  $removePassage,
  $touchedPassage,
  type PassageNode,
  type SaidPassage,
} from './passage-node.ts'
import { isRoom } from './room.ts'
import { inkOf, sizeOf, styleOfInk, styleOfSize } from './rich-nodes.ts'

export type ListKind = 'dots' | 'numbers'
type Format = 'bold' | 'italic' | 'underline'

/** How what is selected looks, or what would be written now. */
export interface Chosen {
  /** What is selected, or the whole text of the link that it is in. */
  text: string
  formats: Format[]
  ink?: Ink | undefined
  size?: Look['size'] | undefined
  link?: string | undefined
  list?: ListKind | undefined
  /** It is one piece, that has no other look. */
  formula?: FormulaLook | undefined
  /** As the form writes it, such as `{centre}`. */
  datum?: { written: string; as?: DatumWay | undefined } | undefined
  /** In how many places there is still something to put, and which one of them this is, if it is one. */
  gaps?: number
  gap?: string | undefined
  /** With which condition it is written, if it is not always. */
  passage?: Partial<Passage> | undefined
  /** The one of a part of what is selected. */
  touchedPassage?: Partial<Passage> | undefined
  /** There is something to put one to. */
  canBePassage?: boolean
}

const nothing: Chosen = { text: '', formats: [] }
const formats: Format[] = ['bold', 'italic', 'underline']

/** What the buttons over a field have to say, and what they do. */
export function useLook(editor: LexicalEditor) {
  const store = useMemo(() => {
    let last = nothing
    return {
      subscribe: (tell: () => void) => editor.registerUpdateListener(tell),
      get: () => {
        const next = editor.read($chosen)
        if (JSON.stringify(next) !== JSON.stringify(last)) last = next
        return last
      },
    }
  }, [editor])
  const chosen = useSyncExternalStore(store.subscribe, store.get)
  return useMemo(() => {
    /** Each one is undone apart from what is written before and after it. */
    const change = (how: (selection: RangeSelection) => void) => {
      const isInText = document.activeElement === editor.getRootElement()
      editor.update(
        () => {
          // At the end, if nobody has been in it yet.
          const selection = $getSelection() ?? $getRoot().selectEnd()
          if ($isRangeSelection(selection)) how(selection)
        },
        {
          discrete: true,
          // To show what is selected, it would take the focus away from the colours.
          tag: [HISTORY_PUSH_TAG, ...(isInText ? [] : [SKIP_DOM_SELECTION_TAG])],
        },
      )
    }
    /** Back in the text, after it. */
    const changeFormula = (next: FormulaLook | undefined) =>
      editor.update(
        () => {
          const before = $chosenFormula()
          if (!next) before?.selectNext(0, 0)
          if (!next) return before?.remove()
          const node = new FormulaNode(next)
          if (before) before.replace(node)
          else $insertNodes([node])
          node.selectNext(0, 0)
        },
        { discrete: true, tag: HISTORY_PUSH_TAG },
      )
    return {
      chosen,
      toggle: (format: Format) => change((selection) => selection.formatText(format)),
      setInk: (ink: Ink | undefined) =>
        change((selection) => $patchStyleText(selection, { color: ink ? styleOfInk(ink) : null })),
      setSize: (size: Look['size'] | undefined) =>
        change((selection) => $patchStyleText(selection, { 'font-size': size ? styleOfSize[size] : null })),
      /** What is a link or is in a list still is. */
      clear: () =>
        change((selection) => {
          for (const each of formats) if (selection.hasFormat(each)) selection.formatText(each)
          $patchStyleText(selection, { color: null, 'font-size': null })
        }),
      setList: (list: ListKind | undefined) =>
        change(() => (list ? $insertList(list === 'dots' ? 'bullet' : 'number') : $removeList())),
      setLink: (link: string, text: string) =>
        change((selection) => {
          $linkIn(selection)?.select(0)
          if (text !== selection.getTextContent()) $replace(selection, text)
          $toggleLink(link)
        }),
      removeLink: () => change(() => $toggleLink(null)),
      /** With the look of what is written there. */
      putDatum: (datum: Datum, names: DataNames) =>
        editor.update(
          () => {
            const node = $createDatumNode(datum, names)
            const before = $chosenDatum()
            if (before && isRoom(before.datum)) {
              before.replace(node.setFormat(before.getFormat()).setStyle(before.getStyle()))
              node.selectEnd()
              return
            }
            const selection = $getSelection()
            if ($isRangeSelection(selection)) node.setFormat(selection.format).setStyle(selection.style)
            $insertNodes([node])
            node.selectEnd()
          },
          { discrete: true, tag: HISTORY_PUSH_TAG },
        ),
      isAtGap: () => editor.read($chosen).gap !== undefined,
      /** To the next one. Whoever is going to fill it in has to see it. */
      goToGap: () =>
        editor.update(
          () => {
            const gap = $nextGap()
            gap?.selectEnd()
            if (gap)
              $onUpdate(() => editor.getElementByKey(gap.getKey())?.scrollIntoView({ block: 'nearest' }))
          },
          { discrete: true, tag: SKIP_DOM_SELECTION_TAG },
        ),
      /** Of the one that is chosen, how it is written. */
      setWay: (as: DatumWay | undefined, names: DataNames) =>
        editor.update(
          () => {
            const before = $chosenDatum()
            const [datum] = before ? piecesOf(before.datum) : []
            if (!before || typeof datum !== 'object') return
            const node = $createDatumNode(datum, names, as)
            before.replace(node.setFormat(before.getFormat()).setStyle(before.getStyle()))
            node.selectEnd()
          },
          { discrete: true, tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] },
        ),
      /** Of what is selected, or of the whole line. */
      putPassage: (passage: Passage, said: SaidPassage) => change(() => $putPassage(passage, said)),
      /** Wherever it is. */
      setCondition: ({ id, showIf }: Passage, said: SaidPassage) =>
        change(() => {
          for (const each of $passages()) if (each.passage === id) each.setCondition(showIf, said)
        }),
      removePassage: () => change(() => $removePassage()),
      setFormula: changeFormula,
      removeFormula: () => changeFormula(undefined),
    }
  }, [editor, chosen])
}

export type LookTools = ReturnType<typeof useLook>

function $chosen(): Chosen {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) {
    const formula = $chosenFormula()
    return formula ? { ...nothing, formula: formula.getFormula() } : nothing
  }
  const list = $findMatchingParent(selection.anchor.getNode(), $isListNode)
  const link = $linkIn(selection)
  const datum = $chosenDatum()
  return {
    text: link?.getTextContent() ?? selection.getTextContent(),
    formats: formats.filter((each) => selection.hasFormat(each)),
    ink: inkOf($getSelectionStyleValueForProperty(selection, 'color')),
    size: sizeOf($getSelectionStyleValueForProperty(selection, 'font-size')),
    link: link?.getURL(),
    list: list ? (list.getListType() === 'number' ? 'numbers' : 'dots') : undefined,
    datum: datum && { written: datum.datum, as: datum.as },
    gaps: $gaps().length,
    gap: datum && isRoom(datum.datum) ? datum.getKey() : undefined,
    passage: passageOf($chosenPassage()),
    touchedPassage: passageOf($touchedPassage()),
    canBePassage: $canBePassage(),
  }
}

const passageOf = (node: PassageNode | undefined): Partial<Passage> | undefined =>
  node && { id: node.passage, ...(node.showIf && { showIf: node.showIf }) }

/** The one of all that is selected, or of the place where it would be written. */
function $linkIn(selection: RangeSelection): LinkNode | undefined {
  const [first, ...others] = selection.getNodes().map((node) => $findMatchingParent(node, $isLinkNode))
  return first && others.every((each) => each?.is(first)) ? first : undefined
}

/** What is selected, with another text that is then what is selected. */
function $replace(selection: RangeSelection, text: string) {
  selection.insertText(text)
  const { key, offset } = selection.anchor
  if ($isTextNode(selection.anchor.getNode())) selection.anchor.set(key, offset - text.length, 'text')
}
