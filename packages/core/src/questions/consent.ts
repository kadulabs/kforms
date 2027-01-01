import { formatAccepted } from '../format.ts'
import { summarizeOptions } from './summary.ts'
import { defineType, questionSchema } from './type.ts'

const accepted = (language?: string) => [{ id: 'yes', label: formatAccepted(language) }]

/**
 * Something to accept, such as the rules of a call. Its `help` is the text, that is read before. Nobody can say that it is not
 * accepted: then it is blank. Which text it was is known by the version of the form.
 */
export const consent = defineType({
  schema: questionSchema('consent', {}),
  isOnlyToSend: true,
  start: () => ({ required: true }),
  read(value) {
    if (value === false) return undefined
    return value === true ? { answer: true } : { problem: { code: 'wrong-kind' } }
  },
  lines: (_answer, _question, language) => [formatAccepted(language)],
  outcomes: { all: () => accepted(), of: () => ['yes'] },
  summarize: (given) =>
    summarizeOptions(
      accepted(),
      given.map(() => ['yes']),
    ),
})
