import type { Part } from './edit.ts'
import { everyPage, type Form } from './form.ts'

/** A page, a block or a question without what it has inside: where it is, and what it says of itself. */
export interface Node {
  id: string
  /** `team` is the page that the unit fills in. */
  kind: 'page' | 'team' | 'block' | 'question'
  /** The page of a block, or the block of a question. */
  parent?: string | undefined
  own: object
}

/** All of them by their identifier, in the order in which they are seen. */
export function nodesOf(form: Form): Map<string, Node> {
  const nodes: Node[] = []
  const add = (kind: Node['kind'], { id }: Part, own: object, parent?: string) =>
    nodes.push({ id, kind, own, parent })
  for (const page of everyPage(form)) {
    const { blocks, ...ownPage } = page
    add(page === form.team ? 'team' : 'page', page, ownPage)
    for (const block of blocks) {
      const { questions, ...ownBlock } = block
      add('block', block, ownBlock, page.id)
      for (const question of questions) add('question', question, question, block.id)
    }
  }
  return new Map(nodes.map((node) => [node.id, node]))
}

/** The parts that are inside one, or the pages. */
export const childrenOf = (nodes: ReadonlyMap<string, Node>, parent: string | undefined): string[] =>
  [...nodes.values()].filter((node) => node.parent === parent).map(({ id }) => id)

/** The same thing, in whatever order its properties are. */
export const isSame = (one: unknown, other: unknown): boolean =>
  one === other || JSON.stringify(one, sorted) === JSON.stringify(other, sorted)

const sorted = (_name: string, value: unknown): unknown =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).toSorted(([one], [other]) => (one < other ? -1 : 1)))
    : value
