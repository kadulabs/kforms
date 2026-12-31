import type { Form } from '@kaduforms/core'
import { Type } from 'typebox'

/**
 * A form that is sent, as it is: it was already reviewed when it was kept.
 * With the schema of all the types of question, the server would take a second to write the first one.
 */
export const WrittenForm = Type.Unsafe<Form>(Type.Unknown({ description: 'The definition of a form' }))
