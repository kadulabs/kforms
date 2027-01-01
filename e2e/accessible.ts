import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** What an automatic check can find in a page, or in a part of it, of the level AA of WCAG 2.2, and that nothing is wider than the window. */
export async function expectAccessible(page: Page, part = 'html') {
  // Before that, what is measured can move.
  await page.evaluate(async () => {
    await document.fonts.ready
    // What is appearing has not yet its colours. What never ends is not waited for, nor what goes with how far down the page is.
    // oxlint-disable-next-line unicorn/consistent-function-scoping -- It runs in the page, which has nothing of what is out of here.
    const ending = () =>
      document
        .getAnimations()
        .filter(
          ({ effect, timeline, playState }) =>
            timeline === document.timeline &&
            playState !== 'finished' &&
            effect?.getComputedTiming().endTime !== Infinity,
        )
    // One can be cut short by another: a button that changes of colour, when the pointer turns out to be on it.
    for (let moving = ending(); moving.length > 0; moving = ending()) {
      // oxlint-disable-next-line no-await-in-loop -- The next ones are not known until these have ended.
      await Promise.allSettled(moving.map(({ finished }) => finished))
    }
  })
  const { violations } = await new AxeBuilder({ page })
    // A page that is inside another one is checked on its own.
    .options({ iframes: false })
    .include(part)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map(({ target }) => target) }))).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}
