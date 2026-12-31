import { type AddressInfo, createServer } from 'node:net'

/** It says that there is a virus where it is written so. It keeps how much it has read each time. */
export async function startAntivirus() {
  const read: number[] = []
  const server = createServer((socket) => {
    let received = Buffer.alloc(0)
    socket.on('error', () => undefined)
    socket.on('data', (part: Buffer) => {
      received = Buffer.concat([received, part])
      const content = contentOf(received)
      if (!content) return
      read.push(content.length)
      const text = content.toString('latin1')
      if (text.includes('it leaves')) return void socket.destroy()
      const answer = text.includes('it fails')
        ? 'INSTREAM size limit exceeded. ERROR'
        : `stream: ${text.includes('a virus') ? 'Pretend-Signature FOUND' : 'OK'}`
      socket.end(`${answer}\0`)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  // It does not keep alive who started it.
  server.unref()
  return {
    address: `127.0.0.1:${(server.address() as AddressInfo).port}`,
    read,
    stop: () => new Promise((resolve) => server.close(resolve)),
  }
}

const command = 'zINSTREAM\0'

/** What there is inside, when all of it has arrived. */
function contentOf(received: Buffer): Buffer | undefined {
  const parts: Buffer[] = []
  let place = command.length
  while (received.length >= place + 4) {
    const length = received.readUInt32BE(place)
    if (length === 0) return Buffer.concat(parts)
    parts.push(received.subarray(place + 4, place + 4 + length))
    place += 4 + length
  }
  return undefined
}
