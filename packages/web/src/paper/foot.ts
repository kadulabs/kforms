import { useLayoutEffect } from 'react'
import type { PaperWords } from './words/es.ts'

/** The foot of the sheets is of the styles. There is nowhere else to say what goes in it. */
export function useFoot(what: string, { sheet }: PaperWords): void {
  const [before, between, after] = sheet.map((part) => JSON.stringify(part))
  const number = `${before} counter(page) ${between} counter(pages) ${after}`
  useLayoutEffect(() => {
    const { style } = document.documentElement
    style.setProperty('--sheet-foot', JSON.stringify(what))
    style.setProperty('--sheet-number', number)
    return () => {
      style.removeProperty('--sheet-foot')
      style.removeProperty('--sheet-number')
    }
  }, [what, number])
}
