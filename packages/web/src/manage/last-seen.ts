let lastSeen: string | undefined

/** The submission that is open: when somebody goes back to the table, it goes on from there. */
export const rememberSeen = (number: string) => void (lastSeen = number)

/** Only once. */
export function takeSeen(): string | undefined {
  const number = lastSeen
  lastSeen = undefined
  return number
}
