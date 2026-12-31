// Reads `.env` from the standard input, and writes the complete one in the standard output. The script runs it.
import { text } from 'node:stream/consumers'
import { updateOptions } from './options.ts'

try {
  const changes = process.argv.slice(2).map((argument) => {
    const [, name, value] = /^([^=]+)=(.*)$/s.exec(argument) ?? []
    if (name === undefined || value === undefined)
      throw new Error(`${argument}: las opciones se escriben NOMBRE=valor.`)
    return [name, value] as const
  })
  process.stdout.write(updateOptions(await text(process.stdin), Object.fromEntries(changes)))
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exitCode = 1
}
