import type { FormLook, Theme } from './look.ts'

// The same as in the styles, for where there are none, such as an email: the colour of each theme, how light it is, and the one
// that is used to write.

/** The one of who has not chosen any. */
export const usualColour = '#2b50ec'
export const themeColours: Record<Theme, string> = {
  sea: '#0b7a8c',
  forest: '#2c7a4b',
  sand: '#8c621b',
  brick: '#b4492a',
  plum: '#7d3c86',
  slate: '#3b4252',
  sun: '#f5b81c',
  night: '#4a63d8',
}

/** `university` is the one of the installation. */
export function colourOf({ theme, color }: FormLook = {}, university = usualColour): string {
  if (!theme) return university
  return theme === 'own' ? (color ?? university) : themeColours[theme]
}

const channels = [1, 3, 5]
/** Of each channel, in how light a colour is seen. */
const weights = [0.2126, 0.7152, 0.0722]

const toLinear = (part: number) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
const fromLinear = (part: number) => (part <= 0.0031308 ? part * 12.92 : 1.055 * part ** (1 / 2.4) - 0.055)

const linearOf = (colour: string) =>
  channels.map((at) => toLinear(parseInt(colour.slice(at, at + 2), 16) / 255))
const luminanceOf = (colour: string) =>
  linearOf(colour).reduce((sum, part, index) => sum + part * weights[index]!, 0)

/** WCAG asks for 4.5 to 1 to write with a colour, here on white. */
export const canWrite = (colour: string): boolean => 1.05 / (luminanceOf(colour) + 0.05) >= 4.5

/** What can be read over a colour: black or white, the one that is seen better. */
export const over = (colour: string): string => (luminanceOf(colour) > 0.179 ? '#000000' : '#ffffff')

/** The one that takes its place where there is something to read. */
export function toWrite(colour: string): string {
  const less = Math.min(1, 0.125 / Math.max(luminanceOf(colour), 0.0001))
  const parts = linearOf(colour).map((part) => Math.round(fromLinear(part * less) * 255))
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}

/** What somebody writes, as it is kept. Nothing, if it is not a colour. */
export const readColour = (written: string): string | undefined => {
  const digits = /^\s*#?([0-9a-f]{6})\s*$/i.exec(written)?.[1]
  return digits && `#${digits.toLowerCase()}`
}
