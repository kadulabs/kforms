// Reads the logo of the university from the standard input and keeps it, or takes it away with `--none`. The script runs it.
import { buffer } from 'node:stream/consumers'
import { readConfig } from '../config.ts'
import { openDatabase } from '../database.ts'
import { keepLogo, largestLogo, readLogo, removeLogo } from '../logo.ts'

const problems = {
  too_big: `Pesa demasiado: puede tener hasta ${largestLogo / 1000} kB. Se descarga cada vez que alguien abre un formulario.`,
  other_format:
    'No es un logotipo en SVG ni en PNG. Pide uno de los dos a quien lleva la imagen de la universidad.',
  without_size: 'Es un SVG que no dice cuánto mide. Ábrelo con un programa de dibujo y guárdalo otra vez.',
}

async function changeLogo(isOnDark: boolean, isNone: boolean): Promise<string> {
  const { databaseUrl, publicUrl } = readConfig(process.env)
  const database = openDatabase(databaseUrl, () => undefined)
  try {
    if (isNone) {
      await removeLogo(database)
      return 'Quitado. Se ve el nombre de la universidad.'
    }
    const content = await buffer(process.stdin)
    const file = readLogo(content)
    if (typeof file === 'string') throw new Error(problems[file])
    await keepLogo(database, file, content, isOnDark)
    return `Puesto. Míralo en ${publicUrl}`
  } finally {
    await database.end()
  }
}

try {
  const options = process.argv.slice(2)
  process.stdout.write(`${await changeLogo(options.includes('--dark'), options.includes('--none'))}\n`)
} catch (error) {
  process.stderr.write(`${(error as Error).message}\n`)
  process.exitCode = 1
}
