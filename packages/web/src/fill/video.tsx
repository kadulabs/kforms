import { type Video, videoSourceOf } from '@kaduforms/core'
import { useState } from 'react'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { hush } from '../reading/speech.ts'

/** The button that was pressed is no longer there. */
const takeFocus = (player: HTMLElement | null) => player?.focus()

/** The one of a question, or of a block. Nothing is asked to the other web until it is pressed. */
export function VideoFigure({ video, isSample = false }: { video: Video; isSample?: boolean }) {
  const text = useWords().fill.video
  const langOf = useLang()
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const source = videoSourceOf(video.url)
  const title = video.title.trim()
  const transcript = video.transcript?.trim()
  const isApart = source?.kind === 'page' || hasFailed
  return (
    <figure className="video" aria-label={title || undefined} inert={isSample}>
      {!source ? (
        <span className="video__play">
          <Icon name="play" />
        </span>
      ) : isApart ? (
        <a
          ref={hasFailed ? takeFocus : undefined}
          className="video__play"
          href={source.address}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={text.open(title)}
        >
          <Icon name="play" />
        </a>
      ) : !isPlaying ? (
        <button
          type="button"
          className="video__play"
          aria-label={text.play(title)}
          onClick={() => {
            hush()
            setIsPlaying(true)
          }}
        >
          <Icon name="play" />
        </button>
      ) : source.kind === 'file' ? (
        // oxlint-disable-next-line jsx-a11y/media-has-caption -- It is in another web: under it is what is said.
        <video
          ref={takeFocus}
          className="video__player"
          src={source.address}
          aria-label={title}
          controls
          autoPlay
          playsInline
          onError={() => setHasFailed(true)}
        />
      ) : (
        <iframe
          ref={takeFocus}
          className="video__player"
          src={source.address}
          title={title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          // oxlint-disable-next-line react/iframe-missing-sandbox -- What it keeps is only of its web, that is another one.
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
          // They want to know in which web they are. They are told that, and not the page.
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <figcaption>
        <b lang={langOf(title)}>{title}</b>
        {source && <p>{(isApart ? text.apart : text.here)(source.site)}</p>}
        <div role="status">{hasFailed && <p>{text.failed}</p>}</div>
      </figcaption>
      {transcript && (
        <details className="fold">
          <summary>
            {text.transcript}
            <Icon name="menu" />
          </summary>
          <p lang={langOf(transcript)}>{transcript}</p>
        </details>
      )}
    </figure>
  )
}
