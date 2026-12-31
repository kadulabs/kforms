import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { longestSearch, type View, writeView } from './view.ts'

const text = messages.submissions
/** Without waiting, each letter would ask the server. */
const pause = 300

/** It searches while somebody writes. */
export function SearchBox({ view }: { view: View }) {
  const navigate = useNavigate()
  const box = useRef<HTMLInputElement>(null)
  const waiting = useRef<number>(undefined)
  const { search = '' } = view

  // The address can change without writing: going back, or taking the search away.
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = search
  }, [search])
  useEffect(() => () => clearTimeout(waiting.current), [])

  const searchNow = () => {
    clearTimeout(waiting.current)
    const written = box.current!.value.trim()
    if (written !== search)
      void navigate({ search: writeView({ ...view, search: written, page: 1 }) }, { replace: true })
  }
  return (
    <search className="search">
      <Icon name="search" />
      <input
        ref={box}
        className="input"
        type="search"
        aria-label={text.search}
        placeholder={text.search}
        defaultValue={search}
        maxLength={longestSearch}
        autoComplete="off"
        onChange={() => {
          clearTimeout(waiting.current)
          waiting.current = window.setTimeout(searchNow, pause)
        }}
        onKeyDown={({ key }) => {
          if (key === 'Enter') searchNow()
        }}
      />
    </search>
  )
}
