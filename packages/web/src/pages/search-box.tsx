import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from './parts.tsx'

/** What is written in the address. */
export const longestSearch = 200
/** Without waiting, each letter would ask the server. */
const pause = 300

interface Props {
  /** What is being looked for. */
  search: string | undefined
  label: string
  /** Where what is found is seen. */
  addressOf: (search: string) => string
}

/** It searches while somebody writes. */
export function SearchBox({ search = '', label, addressOf }: Props) {
  const navigate = useNavigate()
  const box = useRef<HTMLInputElement>(null)
  const waiting = useRef<number>(undefined)

  // The address can change without writing: going back, or taking the search away.
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = search
  }, [search])
  useEffect(() => () => clearTimeout(waiting.current), [])

  const searchNow = () => {
    clearTimeout(waiting.current)
    const written = box.current!.value.trim()
    if (written !== search) void navigate({ search: addressOf(written) }, { replace: true })
  }
  return (
    <search className="search">
      <Icon name="search" />
      <input
        ref={box}
        className="input"
        type="search"
        aria-label={label}
        placeholder={label}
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
