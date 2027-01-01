import { Type, type Static } from 'typebox'

export const FormState = Type.Enum(['draft', 'scheduled', 'open', 'delivered', 'suspended', 'closed'], {
  description:
    'A draft has never been published. A scheduled one opens on its date. Only an open one receives submissions. Nobody answers a delivered one: who manages it writes one for each person. Who runs the installation suspends one while it reviews it',
})
export type FormState = Static<typeof FormState>
