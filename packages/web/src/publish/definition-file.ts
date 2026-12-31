import { type Form, mistakeText, readForm, writeForm } from '@kforms/core'
import { messages } from '../messages.ts'

const text = messages.newForm.file

/** The browser asks where to keep it, or leaves it with the other downloads. */
export function saveFile(slug: string, form: Form): void {
  const address = URL.createObjectURL(new Blob([writeForm(form)], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: address, download: `${slug}.json` })
  link.click()
  URL.revokeObjectURL(address)
}

const mostMistakes = 3

/** The form that a file has, or what is wrong with it. */
export function readFile(content: string): { form: Form } | { problem: string } {
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch {
    return { problem: text.notJson }
  }
  if (typeof value !== 'object' || value === null || !('schemaVersion' in value))
    return { problem: text.other }
  const result = readForm(value)
  if ('form' in result) return result
  const { mistakes } = result
  if (mistakes[0]!.code === 'newer-version') return { problem: mistakeText(mistakes[0]!) }
  const more = mistakes.length - mostMistakes
  const written = mistakes.slice(0, mostMistakes).map(mistakeText)
  return { problem: [text.wrong, ...written, ...(more > 0 ? [text.more(more)] : [])].join(' ') }
}
