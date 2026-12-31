/** What is being pressed does not move until it is released: it would not be under the mouse any more. */
export function whenReleased(then: () => void) {
  if (!document.body.matches(':active')) return then()
  const released = new AbortController()
  const { signal } = released
  for (const name of ['pointerup', 'pointercancel'])
    document.addEventListener(
      name,
      () => {
        released.abort()
        // After the click, that comes later than the release.
        setTimeout(then)
      },
      { signal },
    )
}
