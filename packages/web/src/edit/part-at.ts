import type { Block, Form, Page, Question } from '@kaduforms/core'

interface PartAt {
  page?: Page | undefined
  block?: Block | undefined
  question?: Question | undefined
  /** Inside the smallest of them, such as `options[1].label`. */
  rest: string
}

/** What a path such as `pages[1].blocks[0].questions[2].options[1].label`, or `team.blocks[0].title`, goes through. */
export function partAt(form: Form, path: string): PartAt {
  const [, isOfTeam, p, b, q, rest = ''] =
    /^(?:(team)\b\.?|pages\[(\d+)\]\.?)?(?:blocks\[(\d+)\]\.?)?(?:questions\[(\d+)\]\.?)?(.*)$/.exec(path) ??
    []
  const page = isOfTeam ? form.team : p === undefined ? undefined : form.pages[Number(p)]
  const block = b === undefined ? undefined : page?.blocks[Number(b)]
  const question = q === undefined ? undefined : block?.questions[Number(q)]
  return { page, block, question, rest }
}
