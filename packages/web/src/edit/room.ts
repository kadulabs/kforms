import { blankPattern } from '@kaduforms/core'

/** A day that is written by hand: `__ de ________ de 20__` or `__/__/____`. */
const day = String.raw`_{2,}\s?(?:de\s|[/-])\s?_{2,}\s?(?:del?\s|[/-])\s?(?:(?:20)?_{2,}|20\d{2}\b)`
/** Also what somebody left to be changed: `[Name of the centre]`. */
const room = new RegExp(String.raw`(${day}|_{3,}|${blankPattern})`, 'u')

export const isRoom = (written: string): boolean => written.match(room)?.[0] === written

export const countRoom = (text: string): number => withRoomApart(text).filter(isRoom).length

/** A text, with the places where there is still something to put on their own. */
export const withRoomApart = (text: string): string[] => text.split(room).filter(Boolean)
