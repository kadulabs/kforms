// Fail if a library has a licence that is not in the list: docs/development/architecture.md#technology
import { execFileSync } from 'node:child_process'

const accepted = [
  '0BSD',
  'Apache-2.0',
  'BlueOak-1.0.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'ISC',
  'MIT',
  'MIT-0',
]
/** Only to develop: they are not in what is published. */
const acceptedInDevelopment = [...accepted, 'CC-BY-4.0', 'MPL-2.0', 'Python-2.0']

type Libraries = Record<string, { name: string; versions: string[] }[]>

/** `(MIT OR GPL-2.0)` lets us choose, and `MIT AND ISC` asks for both. */
export function isAccepted(license: string, list: string[]): boolean {
  const parts = license.replaceAll(/[()]/g, '')
  return parts.split(' OR ').some((option) => option.split(' AND ').every((one) => list.includes(one.trim())))
}

function check(scope: '--prod' | '--dev', list: string[]): { count: number; problems: string[] } {
  const output = execFileSync('pnpm', ['licenses', 'list', '--json', '--recursive', scope], {
    encoding: 'utf8',
  })
  const libraries = Object.entries(JSON.parse(output) as Libraries)
  return {
    count: libraries.flatMap(([, group]) => group).length,
    problems: libraries
      .filter(([license]) => !isAccepted(license, list))
      .flatMap(([license, group]) => group.map(({ name }) => `${name}: ${license}`)),
  }
}

if (import.meta.main) {
  const results = [check('--prod', accepted), check('--dev', acceptedInDevelopment)]
  const problems = results.flatMap((result) => result.problems)
  // Without this, a change in the output of pnpm would leave the check always green.
  if (results.some(({ count }) => count === 0))
    problems.push('No library was found: the check does not work.')
  console.log(
    problems.join('\n') ||
      `The licences of ${results.map(({ count }) => count).join(' + ')} libraries are accepted.`,
  )
  process.exitCode = problems.length > 0 ? 1 : 0
}
