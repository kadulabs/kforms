import { type Static, Type } from 'typebox'
import { imageFile } from './questions/image.ts'

const strict = { additionalProperties: false }

/** The ones that Kadu Forms has. With `own`, it is made from the colour that somebody chooses. */
export const themes = ['sea', 'forest', 'sand', 'brick', 'plum', 'slate', 'sun', 'night'] as const
export type Theme = (typeof themes)[number]
export const backdrops = ['grey', 'soft', 'deep'] as const
export type Backdrop = (typeof backdrops)[number]
/** Where the title and what it is about are: at the side, over the questions, in a page before them, or only the title. */
export const covers = ['column', 'top', 'page', 'title'] as const
export type Cover = (typeof covers)[number]
/** The parts of an image that can be the important one. In the middle, nothing is said. */
export const focuses = [
  'top-left',
  'top',
  'top-right',
  'left',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
] as const
export type Focus = (typeof focuses)[number]

const { alt, ...file } = imageFile

/** It goes over the title, cut to the shape of its place. */
export const Banner = Type.Object(
  {
    ...file,
    alt,
    /** It says nothing that is not already written. */
    decorative: Type.Optional(Type.Boolean()),
    /** What has to be seen of it, however it is cut. */
    focus: Type.Optional(Type.Enum([...focuses])),
  },
  strict,
)
export type Banner = Static<typeof Banner>

/** The one of the form, beside its title. The one of the university is always in its place. */
export const FormLogo = Type.Object(
  {
    ...file,
    alt,
    /** It is made to be seen on something dark. */
    onDark: Type.Optional(Type.Boolean()),
  },
  strict,
)
export type FormLogo = Static<typeof FormLogo>

/** Around the questions, in a wide window. It is never under a text, and it says nothing. */
export const Background = Type.Object(file, strict)
export type Background = Static<typeof Background>

/** How a form is seen. Without it, as all the ones of the university. */
export const FormLook = Type.Object(
  {
    theme: Type.Optional(Type.Enum([...themes, 'own'])),
    /** Of the theme `own`: such as `#2b50ec`. */
    color: Type.Optional(Type.String({ pattern: '^#[0-9a-f]{6}$' })),
    /** Of the theme `own`: what is behind the questions. Without it, a soft one of its colour. */
    backdrop: Type.Optional(Type.Enum([...backdrops])),
    cover: Type.Optional(Type.Enum([...covers])),
    banner: Type.Optional(Banner),
    logo: Type.Optional(FormLogo),
    background: Type.Optional(Background),
  },
  strict,
)
export type FormLook = Static<typeof FormLook>
