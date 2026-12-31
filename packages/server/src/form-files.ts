import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type Form, type ImageContents, isSlug, mistakeText, readFormFile, reviewForm } from '@kaduforms/core'

/** Each form with its address, and with the content of its images. */
export type Forms = ReadonlyMap<string, FormFile>
export interface FormFile {
  form: Form
  images: ImageContents
}

/** The forms of a directory. The name of each file is its address: `encuesta.json` is `/encuesta`. */
export function readForms(directory: string): Forms {
  const files = readdirSync(directory).filter((name) => name.endsWith('.json'))
  return new Map(files.map((file) => [file.slice(0, -'.json'.length), readFile(directory, file)]))
}

function readFile(directory: string, file: string): FormFile {
  const fail = (...problems: string[]) => {
    throw new Error(problems.map((problem) => `${file}: ${problem}`).join('\n'))
  }
  if (!isSlug(file.slice(0, -'.json'.length))) fail('ese nombre no puede ser la dirección de un formulario.')
  let content: unknown
  try {
    content = JSON.parse(readFileSync(join(directory, file), 'utf8'))
  } catch (error) {
    return fail((error as Error).message)
  }
  const result = readFormFile(content)
  const mistakes = 'form' in result ? reviewForm(result.form) : result.mistakes
  return 'form' in result && mistakes.length === 0 ? result : fail(...mistakes.map(mistakeText))
}
