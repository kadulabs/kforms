import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { forbiddenImports, importsOf } from './architecture.ts'

test('the imports of a file are found, however they are written', () => {
  const code = `
    import fastify, { type FastifyReply } from 'fastify'
    import type { Form } from "@kaduforms/core"
    import './styles.css'
    export * from './form.ts'
    const pg = await import('pg')
    const day = (name: 'from' | 'to') => written[name]
  `
  expect(importsOf(code)).toEqual(['fastify', '@kaduforms/core', './styles.css', './form.ts', 'pg'])
})

test.each([
  ['packages/core/src/form.ts', 'node:fs'],
  ['packages/core/src/form.ts', 'react'],
  ['packages/core/src/form.ts', 'typebox/compile'],
  ['packages/core/src/form.ts', '@kaduforms/api'],
  ['packages/api/src/form.ts', 'fastify'],
  ['packages/web/src/main.tsx', '@kaduforms/server'],
  ['packages/web/src/main.tsx', '../../server/src/config.ts'],
  ['packages/server/src/http/app.ts', '@kaduforms/web'],
  ['packages/server/src/forms/publish.ts', 'fastify'],
  ['packages/server/src/forms/publish.ts', '@fastify/static'],
  ['packages/server/src/forms/publish.ts', '../http/app.ts'],
])('%s cannot use %s', (file, name) => {
  expect(forbiddenImports(file, `import '${name}'`)).toHaveLength(1)
})

test.each([
  ['packages/core/src/form.ts', './question.ts'],
  ['packages/core/src/form.ts', 'typebox'],
  ['packages/api/src/form.ts', '@kaduforms/core'],
  ['packages/web/src/main.tsx', 'react'],
  ['packages/server/src/http/app.ts', 'fastify'],
  ['packages/server/src/main.ts', './http/app.ts'],
])('%s can use %s', (file, name) => {
  expect(forbiddenImports(file, `import '${name}'`)).toEqual([])
})

const files = globSync('packages/*/src/**/*.{ts,tsx}')

test('there is code to look at', () => {
  expect(files.length).toBeGreaterThan(5)
})

test.each(files)('%s only uses what it can', (file) => {
  expect(forbiddenImports(file, readFileSync(file, 'utf8'))).toEqual([])
})
