import { dashOf, type Ink, inks, linesOf, type Look, type Mark, type Run, tidyMarks } from '@kaduforms/core'
import { $createLinkNode, $isLinkNode } from '@lexical/link'
import { $createListItemNode, $createListNode, $isListNode, type ListNode } from '@lexical/list'
import { getStyleObjectFromCSS } from '@lexical/selection'
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isElementNode,
  $isLineBreakNode,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
  type TextNode,
} from 'lexical'
import { $isDatumNode, $piecesOf, type DataNames } from './datum-node.ts'
import { $isFormulaNode, FormulaNode } from './formula-node.ts'

// Between a text with its marks, which is what a form has, and what the library to write it has.

export interface Written {
  text: string
  marks: Mark[]
}

/** The library only knows of styles, and the page says what each one is. */
export const styleOfInk = (ink: Ink) => `var(--ink-${ink})`
export const styleOfSize = { small: 'var(--letter-small)', large: 'var(--letter-large)' }
export const styleOf = ({ ink, size }: { ink?: Ink | undefined; size?: Look['size'] | undefined }) =>
  [ink && `color: ${styleOfInk(ink)}`, size && `font-size: ${styleOfSize[size]}`].filter(Boolean).join('; ')
export const inkOf = (color = '') => inks.find((ink) => styleOfInk(ink) === color)
export const sizeOf = (size = '') => (['small', 'large'] as const).find((name) => styleOfSize[name] === size)

/** Without its link, that is not of the text but of what is around it. */
export function $lookOf(node: TextNode) {
  const { color, 'font-size': size } = getStyleObjectFromCSS(node.getStyle())
  return {
    bold: node.hasFormat('bold'),
    italic: node.hasFormat('italic'),
    underline: node.hasFormat('underline'),
    ink: inkOf(color),
    size: sizeOf(size),
  }
}

/** Put in the field what a form has. With `data`, what goes between braces is a piece with its name. */
export function $write({ text, marks }: Written, data?: DataNames) {
  const root = $getRoot().clear()
  let list: ListNode | undefined
  for (const { kind, number, runs } of linesOf(text, marks)) {
    const nodes = runs.flatMap((run) => $nodesOf(run, data))
    if (kind === 'text') {
      list = undefined
      root.append($createParagraphNode().append(...nodes))
      continue
    }
    const type = kind === 'dots' ? 'bullet' : 'number'
    if (list?.getListType() !== type) {
      list = $createListNode(type, number)
      root.append(list)
    }
    list.append($createListItemNode().append(...nodes))
  }
}

function $nodesOf(run: Run, data: DataNames | undefined): LexicalNode[] {
  const { text, bold, italic, underline, ink, size, link, math, ownLine, as } = run
  if (math !== undefined) return [new FormulaNode({ math, text, ...(ownLine && { ownLine }) })]
  const nodes = (data && $piecesOf(text, data, as)) ?? [$createTextNode(text)]
  for (const node of nodes) {
    if (bold) node.toggleFormat('bold')
    if (italic) node.toggleFormat('italic')
    if (underline) node.toggleFormat('underline')
    node.setStyle(styleOf({ ink, size }))
  }
  return link === undefined ? nodes : [$createLinkNode(link).append(...nodes)]
}

/** What a form has to have of what is in the field. */
export function $read(): Written {
  let text = ''
  const marks: Mark[] = []
  const readInside = (inside: ElementNode, link?: string) => {
    for (const node of inside.getChildren()) {
      if ($isLineBreakNode(node)) text += '\n'
      else if ($isFormulaNode(node)) {
        const { text: aloud, ...look } = node.getFormula()
        marks.push({ from: text.length, to: text.length + aloud.length, ...look })
        text += aloud
      } else if ($isLinkNode(node)) readInside(node, node.getURL())
      else if ($isElementNode(node)) readInside(node, link)
      else if ($isTextNode(node)) {
        const from = text.length
        const as = $isDatumNode(node) ? node.as : undefined
        text += $isDatumNode(node) ? node.datum : node.getTextContent()
        const { ink, size, ...formats } = $lookOf(node)
        const mark = {
          ...formats,
          ...(ink && { ink }),
          ...(size && { size }),
          ...(link && { link }),
          ...(as && { as }),
        }
        marks.push({ from, to: text.length, ...mark })
      }
    }
  }
  for (const [index, line] of $lines().entries()) {
    text += `${index > 0 ? '\n' : ''}${line.dash}`
    readInside(line.node)
  }
  return { text, marks: tidyMarks(text, marks) }
}

function $lines(): { dash: string; node: ElementNode }[] {
  return $getRoot()
    .getChildren()
    .filter($isElementNode)
    .flatMap((node) =>
      $isListNode(node)
        ? node
            .getChildren()
            .filter($isElementNode)
            .map((each, index) => ({
              dash: dashOf(
                node.getListType() === 'number'
                  ? { kind: 'numbers', number: node.getStart() + index }
                  : { kind: 'dots', number: 1 },
              ),
              node: each,
            }))
        : [{ dash: '', node }],
    )
}
