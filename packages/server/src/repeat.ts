const everyFewSeconds = 5_000

/** Do something again and again while the server is running. What it returns stops it, after what is being done. */
export function repeat(run: () => Promise<unknown>, onError: (error: unknown) => void): () => Promise<void> {
  let isStopped = false
  let timer: NodeJS.Timeout
  let running: Promise<unknown> = Promise.resolve()
  const wait = () => {
    if (!isStopped)
      timer = setTimeout(() => {
        running = run().catch(onError).then(wait)
      }, everyFewSeconds)
  }
  wait()
  return async () => {
    isStopped = true
    clearTimeout(timer)
    await running
  }
}
