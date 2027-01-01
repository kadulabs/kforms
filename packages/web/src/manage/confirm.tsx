import { messages } from '../messages.ts'
import { Asking, type AskingProps } from '../pages/asking.tsx'

/** A question to who manages a form. */
export const Confirm = (props: AskingProps) => <Asking {...props} text={messages.confirm} />
