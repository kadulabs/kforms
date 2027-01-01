import { type Checked, checkAnswers, dayIn, type Form, onDay } from '@kaduforms/core'

/** Who began before midnight and sends it after it is not late. */
export const justNow = (): Date[] => [new Date(), new Date(Date.now() - 3_600_000)]

/**
 * Check what somebody sends, with the limits of the day when it was there. If it can be one of several moments, with any of them
 * it is right; what is wrong is said with the first one.
 */
export const checkToday = (
  form: Form,
  answers: Record<string, unknown>,
  timeZone: string,
  moments?: Date[],
): Checked => checkerToday(form, timeZone, moments)(answers)

/** The same, for many: what is of the day is only looked at once. */
export function checkerToday(
  form: Form,
  timeZone: string,
  moments: Date[] = justNow(),
): (answers: Record<string, unknown>) => Checked {
  const days = new Set(moments.map((moment) => dayIn(timeZone, moment)))
  const forms = [...days].map((day) => onDay(form, day))
  return (answers) => {
    const checked = forms.map((each) => checkAnswers(each, answers))
    return checked.find(({ problems }) => problems.length === 0) ?? checked[0]!
  }
}
