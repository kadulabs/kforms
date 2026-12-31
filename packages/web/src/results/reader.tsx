import { createContext, type ReactNode, use } from 'react'
import { numbersIn } from './amounts.ts'
import { es, type ResultWords } from './words/es.ts'

/** The words and the numbers of the charts, in a language. */
export type Reader = ReturnType<typeof readerOf>
export const readerOf = (text: ResultWords) => ({ text, ...numbersIn(text) })

/** Who manages a form reads them in Spanish. */
const Context = createContext(readerOf(es))
export const useReader = (): Reader => use(Context)

export const ReadIn = ({ words, children }: { words: ResultWords; children: ReactNode }) => (
  <Context value={readerOf(words)}>{children}</Context>
)
