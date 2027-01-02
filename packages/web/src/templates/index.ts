import type { Answers, Form } from '@kaduforms/core'
import activity from './activity.json' with { type: 'json' }
import agreement from './agreement.json' with { type: 'json' }
import certificate from './certificate.json' with { type: 'json' }
import conference from './conference.json' with { type: 'json' }
import courseSubject from './course-subject.json' with { type: 'json' }
import delegates from './delegates.json' with { type: 'json' }
import grants from './grants.json' with { type: 'json' }
import incident from './incident.json' with { type: 'json' }
import loan from './loan.json' with { type: 'json' }
import request from './request.json' with { type: 'json' }
import researchConsent from './research-consent.json' with { type: 'json' }
import room from './room.json' with { type: 'json' }
import satisfaction from './satisfaction.json' with { type: 'json' }
import training from './training.json' with { type: 'json' }
import travelExpenses from './travel-expenses.json' with { type: 'json' }
import workshop from './workshop.json' with { type: 'json' }

// Each one is the definition of a form, as the one that is downloaded in «Publicar». To add another one, its file and its line here.
// Its `summary` is what is said of it before it is chosen, and what its person has to write is between brackets.

export const templateUses = ['opinion', 'registration', 'research', 'procedure'] as const
export type TemplateUse = (typeof templateUses)[number]

export interface Template {
  /** The last part of its address. */
  name: string
  use: TemplateUse
  form: Form
  /** Nobody answers it, and it is created like that: this is something of somebody, to see what each person will read. */
  delivered?: Answers
}

/** What is wrong in a file is seen in the tests. */
const template = (use: TemplateUse, name: string, form: unknown, delivered?: Answers): Template => ({
  name,
  use,
  form: form as Form,
  ...(delivered && { delivered }),
})

/** In the order in which they are seen. */
export const templates: readonly Template[] = [
  template('opinion', 'satisfaction', satisfaction),
  template('opinion', 'course-subject', courseSubject),
  template('opinion', 'training', training),
  template('registration', 'activity', activity),
  template('registration', 'workshop', workshop),
  template('registration', 'conference', conference),
  template('research', 'research-consent', researchConsent),
  template('research', 'agreement', agreement),
  template('procedure', 'request', request),
  template('procedure', 'grants', grants),
  template('procedure', 'travel-expenses', travelExpenses),
  template('procedure', 'room', room),
  template('procedure', 'loan', loan),
  template('procedure', 'incident', incident),
  template('procedure', 'delegates', delegates),
  template('procedure', 'certificate', certificate, {
    name: 'Ana García López',
    course: 'Primeros auxilios',
    hours: 20,
    when: 'del 15 al 19 de marzo de 2027',
    passed: true,
  }),
]

/** What is said of a template is not what its form says of itself. */
export const formFrom = ({ form }: Template, title: string): Form => ({ ...form, title, summary: '' })
