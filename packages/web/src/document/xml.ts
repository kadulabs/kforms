/** An element of an XML document. */
export interface Element {
  name: string
  attributes: Record<string, string>
  children: (Element | string)[]
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const decode = (text: string) =>
  text.replaceAll(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, name: string) =>
    name.startsWith('#')
      ? String.fromCodePoint(Number(name.replace('#', '0').replace(/^0(?=\d)/, '')))
      : (entities[name] ?? whole),
  )

/**
 * What a well formed document has. The one of the browser also reads it, but the tests have none. It knows nothing of the entities that a
 * document can define: none of the ones of Word does it.
 */
export function readXml(content: string): Element {
  const root: Element = { name: '', attributes: {}, children: [] }
  const open = [root]
  for (const [, comment, data, closed, name, written = '', single, text] of content.matchAll(
    /(<!--.*?-->|<[?!][^[>]*>)|<!\[CDATA\[(.*?)\]\]>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+)/gs,
  )) {
    const inside = open.at(-1)!
    if (comment) continue
    if (closed) {
      if (open.length > 1) open.pop()
    } else if (name) {
      const element: Element = { name, attributes: attributesIn(written), children: [] }
      inside.children.push(element)
      if (!single) open.push(element)
    } else inside.children.push(data ?? decode(text!))
  }
  return root
}

const attributesIn = (written: string) =>
  Object.fromEntries(
    [...written.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([, name, double, single]) => [
      name!,
      decode(double ?? single ?? ''),
    ]),
  )

export const isElement = (child: Element | string): child is Element => typeof child !== 'string'

export const elementsIn = ({ children }: Element): Element[] => children.filter(isElement)

/** The first one inside another, by its path: `find(style, 'w:pPr', 'w:numPr')`. */
export function find(element: Element | undefined, ...path: string[]): Element | undefined {
  let found = element
  for (const name of path) found = found?.children.filter(isElement).find((child) => child.name === name)
  return found
}
