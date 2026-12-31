import { getDocument, GlobalWorkerOptions, type PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { Field, PageContent, Text } from './layout.ts'
import { inFont } from './line.ts'

// The version for browsers that are not the last ones: the other one asks for some of a few months ago.

export interface PdfReading {
  /** Where the program that reads it is: it does it apart, and the page goes on answering. */
  worker?: string
  signal?: AbortSignal
  /** The page that is going to be read, from 1. */
  onPage?: (page: number, pages: number) => void
}

/** What each page has, one after another: a long document takes some seconds. */
export async function readPdf(
  content: Uint8Array,
  { worker, signal, onPage }: PdfReading = {},
): Promise<PageContent[]> {
  if (worker) GlobalWorkerOptions.workerSrc = worker
  const task = getDocument({
    data: content,
    // Only its text is needed: neither its images nor to draw its letters. The name of each font says whether it is bold.
    disableFontFace: true,
    fontExtraProperties: true,
    maxImageSize: 1,
    useWasm: false,
    verbosity: 0,
  })
  try {
    const document = await task.promise
    const pages: PageContent[] = []
    for (let number = 1; number <= document.numPages; number += 1) {
      signal?.throwIfAborted()
      onPage?.(number, document.numPages)
      const page = await document.getPage(number)
      pages.push(await readPage(page))
      page.cleanup()
    }
    return pages
  } finally {
    await task.destroy()
  }
}

async function readPage(page: PDFPageProxy): Promise<PageContent> {
  const [left = 0, bottom = 0, , top = 0] = page.view
  const { items } = await page.getTextContent()
  // The fonts only come with what is drawn.
  await page.getOperatorList()
  const texts = items.flatMap((item): Text[] => {
    if (!('str' in item) || item.str === '') return []
    const [a, b, , , x, y] = item.transform as number[]
    // What is turned is at a side of the page, or under everything: it is not of the form.
    if (Math.abs(b!) > Math.abs(a!)) return []
    const font = page.commonObjs.has(item.fontName)
      ? (page.commonObjs.get(item.fontName) as { name?: string })
      : {}
    return [
      {
        text: inFont(item.str, font.name?.replace(/^[A-Z]{6}\+/, '')),
        x: x! - left,
        y: top - y!,
        width: item.width,
        size: Math.hypot(a!, b!),
        isBold: /bold|black|heavy|demi/i.test(font.name ?? ''),
      },
    ]
  })
  const annotations = (await page.getAnnotations()) as Annotation[]
  const fields = annotations.flatMap((annotation) => fieldOf(annotation, { left, top }))
  return { height: top - bottom, texts, fields }
}

interface Annotation {
  subtype?: string
  fieldType?: string
  rect: [number, number, number, number]
  checkBox?: boolean
  radioButton?: boolean
  multiLine?: boolean
  hidden?: boolean
  options?: { displayValue: string }[]
}

function fieldOf(annotation: Annotation, { left, top }: { left: number; top: number }): Field[] {
  const { subtype, fieldType, rect, checkBox, radioButton, multiLine, hidden, options } = annotation
  if (subtype !== 'Widget' || hidden) return []
  const [x, low, right, high] = rect
  const place = { x: x - left, y: top - (low + high) / 2, width: right - x }
  if (fieldType === 'Tx') return [{ kind: multiLine ? 'long-text' : 'text', ...place }]
  if (checkBox) return [{ kind: 'square', ...place }]
  if (radioButton) return [{ kind: 'circle', ...place }]
  const names = options?.map(({ displayValue }) => displayValue).filter((name) => name.trim())
  return fieldType === 'Ch' && names?.length ? [{ kind: 'list', ...place, options: names }] : []
}
