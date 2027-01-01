import { endingOf, type FormDocument, formatSize } from '@kaduforms/core'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'

/** Its name goes in the address: it is the one that it has when it is downloaded. */
export const documentAddress = ({ sha256, name }: Pick<FormDocument, 'sha256' | 'name'>): string =>
  `/api/documents/${sha256}/${encodeURIComponent(name)}`

/** What kind of file it is, as people call it: «DOCX». */
export const kindOfDocument = ({ name }: Pick<FormDocument, 'name'>): string =>
  (endingOf(name) ?? '').toUpperCase()

/** What a question, or a block, gives to download: a model to fill in, or what has to be read before answering. */
export function Handouts({ documents, isSample }: { documents: FormDocument[]; isSample?: boolean }) {
  const { fill, language } = useWords()
  const langOf = useLang()
  return (
    <ul className="handouts" aria-label={fill.documents} inert={isSample}>
      {documents.map((document) => {
        const title = document.title.trim() || document.name
        return (
          <li key={document.id}>
            <a className="handout" href={documentAddress(document)} download={document.name}>
              <Icon name="download" />
              <span lang={langOf(title)}>{title}</span>{' '}
              <small>
                {[kindOfDocument(document), formatSize(document.size, language)].filter(Boolean).join(', ')}
              </small>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
