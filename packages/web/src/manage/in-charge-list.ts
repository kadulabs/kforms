import { type ExpectedOption, mostInCharge } from '@kaduforms/api'
import { readEmails, simplified } from '@kaduforms/core'
import { emailsOf } from './expected-view.ts'

/** Why a line is not understood: what it names is not in the list, or is there several times, or what is wrong with its emails. */
export type WrongLine = 'unknown' | 'several' | 'not-an-email' | 'too-many'

interface Line {
  /** From 1. */
  line: number
  written: string
}

/** What a list that somebody has pasted says. */
export interface PastedList {
  /** Who would be in charge of each one that changes, in the order of the list of the form. */
  changes: { option: ExpectedOption; emails: string[] }[]
  /** How many are already like that. */
  same: number
  wrong: (Line & { why: WrongLine })[]
  /** The ones that are in the list, and say nobody: they stay as they are. */
  withoutEmail: number
}

const keyOf = (text: string) => simplified(text).replaceAll(/\s+/g, ' ').trim()

/** The ones with the same people, in any order. */
export const isSamePeople = (some: string[], others: string[]) =>
  some.length === others.length && some.every((email) => others.includes(email))

const isEmail = (text: string) => text.includes('@')

/** What there is in a line: the cells of a spreadsheet or, if somebody has written it, what it names and its emails. */
function partsOf(written: string): { names: string[]; emails: string } {
  const cells = written.split('\t')
  if (cells.length > 1)
    return { names: cells.filter((cell) => !isEmail(cell)), emails: cells.filter(isEmail).join(', ') }
  const words = written.split(/[\s,;<>"()]+/).filter(isEmail)
  const name = words.reduce((rest, word) => rest.replace(word, ' '), written)
  // What is left of what joined them, as in `Derecho: <ana@example.org>`.
  return { names: [name.replaceAll(/^[\s"]+|[\s,;:<>"()–-]+$/g, '')], emails: words.join(', ') }
}

/** Who is in charge of each option, as it comes from a spreadsheet: in each line, one of them and its emails. */
export function readInChargeList(pasted: string, options: ExpectedOption[]): PastedList {
  const byName = Map.groupBy(options, ({ label }) => keyOf(label))
  const people = new Map<string, string[]>()
  const wrong: PastedList['wrong'] = []
  let withoutEmail = 0
  for (const [index, written] of pasted.split(/\r?\n/).entries()) {
    const { names, emails: said } = partsOf(written)
    const keys = names.map(keyOf)
    // The first cell that names one of them: another one can be a number, or its state.
    const named = keys.map((key) => byName.get(key)).find(Boolean)
    if (!said) {
      if (named) withoutEmail += 1
      continue
    }
    const found =
      named && named.length > 1
        ? named.filter(({ group }) => group !== undefined && keys.includes(keyOf(group)))
        : named
    const { emails, wrong: notEmails } = readEmails(said)
    const isWrong = (why: WrongLine) =>
      void wrong.push({ line: index + 1, written: written.replaceAll(/\s+/g, ' ').trim(), why })
    if (notEmails.length > 0) isWrong('not-an-email')
    else if (!named) isWrong('unknown')
    else if (found!.length !== 1) isWrong('several')
    else {
      const [{ id }] = found as [ExpectedOption]
      // The same one can be in several lines, with somebody in each one.
      const all = [...new Set([...(people.get(id) ?? []), ...emails.map((email) => email.toLowerCase())])]
      if (all.length > mostInCharge) isWrong('too-many')
      else people.set(id, all)
    }
  }
  const asked = options.flatMap((option) => {
    const emails = people.get(option.id)
    return emails ? [{ option, emails }] : []
  })
  const changes = asked.filter(({ option, emails }) => !isSamePeople(emailsOf(option), emails))
  return { changes, same: asked.length - changes.length, wrong, withoutEmail }
}
