import { Type, type Static } from 'typebox'
import { Allowlist } from './allowlist.ts'
import { FormSummary } from './form.ts'
import { FormState } from './state.ts'

/** How many letters each thing that is said of a section can have. */
export const longestInSection = { name: 80, summary: 400, contact: 200 } as const

/** Forms that go together in the home page, such as the ones of an office. */
export const Section = Type.Object({
  slug: Type.String({ description: 'Its address, after `/section/`' }),
  name: Type.String(),
  summary: Type.Optional(Type.String({ description: 'What it is for' })),
  contact: Type.Optional(Type.String({ description: 'Where to write with a doubt' })),
})
export type Section = Static<typeof Section>

/** The page of a section, for anybody. */
export const SectionPage = Type.Object({
  section: Section,
  forms: Type.Array(FormSummary, { description: 'The ones that who asks can open now, by their title' }),
})
export type SectionPage = Static<typeof SectionPage>

/** For who runs the installation. */
export const ListedSection = Type.Object({
  ...Section.properties,
  isLimited: Type.Boolean({ description: 'Only who is in its list can put a form in it' }),
  allowed: Type.Integer({ description: 'How many people and groups are in its list' }),
  forms: Type.Integer({ description: 'How many are in it, also the ones that nobody can answer now' }),
})
export type ListedSection = Static<typeof ListedSection>

export const SectionList = Type.Object({ sections: Type.Array(ListedSection, { description: 'By name' }) })
export type SectionList = Static<typeof SectionList>

/** A form that somebody has put in a section. */
export const FormInSection = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  state: FormState,
  owner: Type.String({ description: 'The name of whose it is: a person, or a group' }),
})
export type FormInSection = Static<typeof FormInSection>

export const ManagedSection = Type.Object({
  ...Section.properties,
  isLimited: ListedSection.properties.isLimited,
  allowlist: Allowlist,
  forms: Type.Array(FormInSection, { description: 'By their title' }),
})
export type ManagedSection = Static<typeof ManagedSection>

const Name = Type.String({
  minLength: 1,
  maxLength: longestInSection.name,
  pattern: '\\S',
  description: 'There are not two with the same one, without looking at capital letters nor accents',
})

/** Its address comes from its name. Nobody can put a form in it until somebody is added to its list. */
export const NewSection = Type.Object({ name: Name }, { additionalProperties: false })
export type NewSection = Static<typeof NewSection>

export const SectionAddress = Type.Object({ slug: Type.String() })
export type SectionAddress = Static<typeof SectionAddress>

/** What does not come stays as it is. A text that says nothing is not there. */
export const SectionChange = Type.Partial(
  Type.Object(
    {
      slug: Type.String({ description: 'The ones that it has had still arrive to it' }),
      name: Name,
      summary: Type.String({ maxLength: longestInSection.summary }),
      contact: Type.String({ maxLength: longestInSection.contact }),
      isLimited: Type.Boolean(),
    },
    { additionalProperties: false, minProperties: 1 },
  ),
)
export type SectionChange = Static<typeof SectionChange>

/** The ones where who asks can put a form, and the one where it already is. */
export const SectionChoices = Type.Object({
  sections: Type.Array(Type.Object({ id: Type.String({ format: 'uuid' }), name: Type.String() })),
})
export type SectionChoices = Static<typeof SectionChoices>
