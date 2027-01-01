import { type Block, type Question, type Video, videoSourceOf } from '@kaduforms/core'
import { useId } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { DocumentsProperty, useDocuments } from './documents-property.tsx'
import { TextProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { ImageProperty } from './image-property.tsx'
import { useFocus } from './use-focus.ts'

const { video: text, documents: ofDocuments } = messages.edit.properties

/** What there is in a question, or in a block, besides its text: an image, a video, and documents to download. */
export function MediaProperties({ part }: { part: Question | Block }) {
  const { write } = useEditor()
  const { id, video } = part
  const label = useId()
  const add = `${label}-add`
  const focusOn = useFocus()
  const set = (changes: { [Name in keyof Video]?: Video[Name] | undefined }, field?: string) => {
    const next = Object.entries({ ...video, ...changes }).filter(([, value]) => value !== undefined)
    write(id, { video: Object.fromEntries(next) as Video }, field)
  }
  const documents = useDocuments(part)
  const addVideo = (
    <button
      type="button"
      className="choices__add"
      id={add}
      onClick={() => {
        focusOn(ids.videoAddress)
        set({ url: '', title: '' })
      }}
    >
      <Icon name="video" />
      {text.add}
    </button>
  )
  const addDocument = (
    <button
      type="button"
      className="choices__add"
      id={documents.buttons.add}
      onClick={() => documents.choose()}
    >
      <Icon name="sheet" />
      {ofDocuments.add}
    </button>
  )
  return (
    <>
      <ImageProperty
        part={part}
        others={[
          ...(video ? [] : [{ name: text.title, button: addVideo }]),
          ...(documents.canAdd && !documents.isUsed ? [{ name: ofDocuments.one, button: addDocument }] : []),
        ]}
      />
      {video && (
        <div className="props__own" role="group" aria-labelledby={label}>
          <p className="question__label" id={label}>
            {text.title}
          </p>
          <div className="media__one">
            <span className="media__thumb">
              <Icon name="video" />
            </span>
            <WhereItIs url={video.url} />
            <span className="media__actions">
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  focusOn(add)
                  write(id, { video: undefined })
                }}
              >
                {text.remove}
              </button>
            </span>
          </div>
          <TextProperty
            id={ids.videoAddress}
            label={text.url}
            help={text.urlHelp}
            value={video.url}
            onChange={(url) => set({ url }, 'video-url')}
          />
          <TextProperty
            id={ids.videoTitle}
            label={text.about}
            help={text.aboutHelp}
            value={video.title}
            onChange={(title) => set({ title }, 'video-title')}
          />
          <TextProperty
            id="video-transcript"
            label={text.transcript}
            help={text.transcriptHelp}
            rows={3}
            isLong
            value={video.transcript}
            onChange={(transcript) => set({ transcript: transcript || undefined }, 'video-transcript')}
          />
        </div>
      )}
      <DocumentsProperty {...documents} />
    </>
  )
}

/** With what is written until now, how it will be seen. */
function WhereItIs({ url }: { url: string }) {
  const source = videoSourceOf(url)
  return (
    <span className="media__name">
      {source?.site ?? text.nowhere}
      <small>
        {source ? (source.kind === 'page' ? text.apart : text.here) : url.trim() && text.notWhole}
      </small>
    </span>
  )
}
