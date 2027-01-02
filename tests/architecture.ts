import { posix } from 'node:path'

/**
 * Which part can use which. It is the rule of docs/development/architecture.md#code-layout, and the only place of the
 * code where it is written.
 */
const packages: Record<string, { own: string[]; others: boolean }> = {
  core: { own: [], others: false },
  api: { own: ['core'], others: false },
  server: { own: ['core', 'api'], others: true },
  web: { own: ['core', 'api'], others: true },
}
/** What describes the forms in `core` and the messages in `api`: it runs in both sides. */
const allowedInBoth = ['typebox', 'typebox/value']
/** Only these files know the framework: the rest of the server could go on with another one. */
const knowsHttp = (path: string) => path.startsWith('http/') || path === 'main.ts'

export function importsOf(code: string): string[] {
  // The word alone, as in `'from' | 'to'`, is not an import.
  const pattern = /(?<!['"])\b(?:from|import)\s*\(?\s*['"]([^'"\n]+)['"]/g
  return [...code.matchAll(pattern)].flatMap(([, name]) => name ?? [])
}

export function forbiddenImports(file: string, code: string): string[] {
  const [, name = '', path = ''] = /^packages\/([^/]+)\/src\/(.+)$/.exec(file) ?? []
  const rule = packages[name]
  if (!rule) return [`${file}: the package ${name} has no rule`]

  const isForbidden = (imported: string) => {
    if (imported.startsWith('.')) {
      const target = posix.join(posix.dirname(path), imported)
      return target.startsWith('..') || (name === 'server' && !knowsHttp(path) && knowsHttp(target))
    }
    if (imported.startsWith('@kaduforms/')) return !rule.own.includes(imported.slice('@kaduforms/'.length))
    if (name === 'server' && /^(@fastify\/|fastify)/.test(imported)) return !knowsHttp(path)
    return !rule.others && !allowedInBoth.includes(imported)
  }
  return importsOf(code)
    .filter(isForbidden)
    .map((imported) => `${file} cannot use ${imported}`)
}
