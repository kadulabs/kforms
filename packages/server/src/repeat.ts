const everyFewSeconds = 5_000

/**
 * Do something again and again while the server is running. What it returns stops it, after what is being done: if that is long, it
 * can ask whether it has to stop.
 */
export function repeat(
  run: (isStopped: () => boolean) => Promise<unknown>,
  onError: (error: unknown) => void,
): () => Promise<void> {
  let isStopped = false
  let timer: NodeJS.Timeout
  let running: Promise<unknown> = Promise.resolve()
  const wait = () => {
    if (!isStopped)
      timer = setTimeout(() => {
        running = run(() => isStopped)
          .catch(onError)
          .then(wait)
      }, everyFewSeconds)
  }
  wait()
  return async () => {
    isStopped = true
    clearTimeout(timer)
    await running
  }
}
