import { Type, type Static } from 'typebox'

export const FormState = Type.Enum(['draft', 'scheduled', 'open', 'suspended', 'closed'], {
  description:
    'A draft has never been published. A scheduled one opens on its date. Only an open one receives submissions. Who runs the installation suspends one while it reviews it',
})
export type FormState = Static<typeof FormState>
