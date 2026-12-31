import type { ClosedForm } from '@kforms/api'
import { messages } from '../messages.ts'
import { FormCard } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'

const text = messages.closed

/** Who arrives late has to know that it is this form, and whom to ask. */
export const ClosedPage = ({ form }: { form: ClosedForm }) => (
  <FormFrame
    form={form}
    part={text.title}
    side={
      <div className="form-intro">
        <h1>{form.title}</h1>
        <FormCard form={form} />
      </div>
    }
  >
    <div className="block block--fit">
      <div className="message">
        <h2 className="message__title">{text.title}</h2>
        <p className="message__text">{form.contact?.trim() ? text.askContact : text.detail}</p>
      </div>
    </div>
  </FormFrame>
)
