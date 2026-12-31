import { connect } from 'node:net'

/** The name of the virus that something has, or nothing if it has none. It fails if it could not be known. */
export type Scan = (content: AsyncIterable<Buffer>) => Promise<string | undefined>

/** It is not doing anything. */
const longestSilence = 60_000

/** ClamAV, with its own protocol: https://docs.clamav.net/manual/Usage/Scanning.html#clamd */
export function connectAntivirus(address: string): Scan {
  const [host, port] = address.split(':') as [string, string]
  return async (content) => {
    const socket = connect({ host, port: Number(port) })
    socket.setTimeout(longestSilence, () => socket.destroy(new Error('The antivirus does not answer.')))
    let answer = ''
    const answered = new Promise<void>((resolve, reject) => {
      socket
        .on('data', (part) => (answer += part.toString()))
        .on('end', resolve)
        .on('error', reject)
      socket.on('close', () => reject(new Error('The antivirus has left.')))
    })
    // It can say that it does not want more before the end.
    answered.catch(() => undefined)
    try {
      const write = (part: Buffer) =>
        socket.write(part) || socket.destroyed
          ? undefined
          : Promise.race([new Promise((resolve) => socket.once('drain', resolve)), answered])
      await write(Buffer.from('zINSTREAM\0'))
      for await (const part of content) {
        await write(lengthOf(part.length))
        await write(part)
      }
      await write(lengthOf(0))
      await answered
    } finally {
      socket.destroy()
    }
    const [, virus] = /^stream: (.+) FOUND\0?$/.exec(answer) ?? []
    if (!virus && !/^stream: OK\0?$/.test(answer)) throw new Error(`The antivirus says: ${answer}`)
    return virus
  }
}

function lengthOf(length: number): Buffer {
  const bytes = Buffer.alloc(4)
  bytes.writeUInt32BE(length)
  return bytes
}
