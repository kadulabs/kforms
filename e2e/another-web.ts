// A page of another web that has one of this application inside.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { type Page, test } from '@playwright/test'

const webs: Server[] = []
test.afterEach(() => {
  for (const web of webs.splice(0)) web.close()
})

/**
 * A page of another web, with what the application says that has to be written in it. It has its own server, because the
 * browser does not let a page that comes from nowhere open one of this machine.
 */
export async function openInAnotherWeb(page: Page, code: string) {
  const web = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(`<!doctype html><html lang="es"><title>Otra web</title><h1>Otra web</h1>${code}</html>`)
  })
  webs.push(web)
  await new Promise<void>((resolve) => {
    web.listen(0, 'localhost', resolve)
  })
  const other = await (await page.context().browser()!.newContext()).newPage()
  // For the browser, another name of this machine is another web.
  const address = `http://localhost:${(web.address() as AddressInfo).port}/`
  await other.goto(address)
  return { other, address, frame: other.frameLocator('iframe') }
}
