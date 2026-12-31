import type { Mark } from '@kaduforms/core'
import {
  $getSelection,
  $isNodeSelection,
  DecoratorNode,
  type EditorConfig,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from 'lexical'
import { withDrawing } from '../formulas/drawing.ts'

export interface FormulaLook extends Required<Pick<Mark, 'math'>>, Pick<Mark, 'ownLine'> {
  /** How it is read. */
  text: string
}

type Serialized = Spread<{ formula: FormulaLook }, SerializedLexicalNode>

/** A formula in the field where a text is written. It is one piece: it is chosen, copied and removed at once. */
export class FormulaNode extends DecoratorNode<null> {
  readonly formula: FormulaLook

  constructor(formula: FormulaLook, key?: NodeKey) {
    super(key)
    this.formula = formula
  }

  static override getType() {
    return 'formula'
  }

  static override clone(node: FormulaNode) {
    return new FormulaNode(node.formula, node.getKey())
  }

  static override importJSON({ formula }: Serialized) {
    return new FormulaNode(formula)
  }

  override exportJSON(): Serialized {
    return { ...super.exportJSON(), type: 'formula', version: 1, formula: this.getFormula() }
  }

  getFormula(): FormulaLook {
    return this.getLatest().formula
  }

  /** So that it has it also in what is copied to another program. */
  override getTextContent() {
    return this.getFormula().text
  }

  override createDOM(_config: EditorConfig, _editor: LexicalEditor) {
    const { math, text, ownLine } = this.formula
    const box = document.createElement('span')
    box.className = `formula${ownLine ? ' formula--line' : ''}`
    const drawing = document.createElement('span')
    drawing.className = 'formula__drawing'
    drawing.textContent = text
    box.append(drawing)
    void withDrawing(({ draw }) => {
      if (!draw(math, drawing, ownLine)) {
        drawing.textContent = text
        return
      }
      drawing.ariaHidden = 'true'
      const aloud = document.createElement('span')
      aloud.className = 'visually-hidden'
      aloud.textContent = text
      box.append(aloud)
    })
    return box
  }

  /** Another one takes its place when it changes. */
  override updateDOM() {
    return false
  }

  override decorate() {
    return null
  }
}

export const $isFormulaNode = (node: LexicalNode | null | undefined): node is FormulaNode =>
  node instanceof FormulaNode

/** Only when it is chosen by itself: with what is around it, it is a part of the text. */
export function $chosenFormula(): FormulaNode | undefined {
  const selection = $getSelection()
  const [node, ...others] = $isNodeSelection(selection) ? selection.getNodes() : []
  return $isFormulaNode(node) && others.length === 0 ? node : undefined
}
