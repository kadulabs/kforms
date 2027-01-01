import { type Checked, checkAnswers, dayIn, type Form, onDay } from '@kaduforms/core'

/** Who began before midnight and sends it after it is not late. */
export const justNow = (): Date[] => [new Date(), new Date(Date.now() - 3_600_000)]

/**
 * Check what somebody sends, with the limits of the day when it was there. If it can be one of several moments, with any of them
 * it is right; what is wrong is said with the first one.
 */
export function checkToday(
  form: Form,
  answers: Record<string, unknown>,
  timeZone: string,
  moments: Date[] = justNow(),
): Checked {
  const days = new Set(moments.map((moment) => dayIn(timeZone, moment)))
  const checked = [...days].map((day) => checkAnswers(onDay(form, day), answers))
  return checked.find(({ problems }) => problems.length === 0) ?? checked[0]!
}
