import { useEffect } from 'react'
import { useRevalidator } from 'react-router'

/** In milliseconds. */
const nextLook = 3000

/** While some emails are being sent, how they go is asked for again from time to time. */
export function useLookAgain(isSending: boolean) {
  const { revalidate } = useRevalidator()
  useEffect(() => {
    if (!isSending) return undefined
    const timer = setInterval(() => void revalidate(), nextLook)
    return () => clearInterval(timer)
  }, [isSending, revalidate])
}
