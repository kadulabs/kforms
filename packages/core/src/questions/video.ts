import { type Static, Type } from 'typebox'

/** The part of an address that is looked at here. */
interface Address {
  href: string
  protocol: string
  hostname: string
  username: string
  pathname: string
  searchParams: { get: (name: string) => string | null }
}
// It is in the browsers and in the server, but not in the language: the types of this package do not have it.
declare const URL: { new (written: string): Address; canParse: (written: string) => boolean }

/** It is not kept here: it is in another web, and nobody asks it for anything until somebody wants to see it. */
export const Video = Type.Object(
  {
    /** Where it is seen. A draft can have it half written. */
    url: Type.String({ maxLength: 500 }),
    /** What it is about. */
    title: Type.String({ maxLength: 500 }),
    /** What is said in it, for who cannot hear it. */
    transcript: Type.Optional(Type.String({ maxLength: 10_000 })),
  },
  { additionalProperties: false },
)
export type Video = Static<typeof Video>

/** The only other webs that can be inside a page. They have a way to be there without following who looks at them. */
export const videoSites = {
  youtube: 'https://www.youtube-nocookie.com',
  vimeo: 'https://player.vimeo.com',
}

export interface VideoSource {
  /** `frame` is the player of one of those webs; `file`, a video that the browser plays; `page`, any other thing, that is opened apart. */
  kind: 'frame' | 'file' | 'page'
  address: string
  /** The name of the web that it is in, for who is going to connect to it. */
  site: string
}

/** How a video is seen. Nothing, if that is not a whole address. */
export function videoSourceOf(written: string): VideoSource | undefined {
  if (!URL.canParse(written.trim())) return undefined
  const url = new URL(written.trim())
  // In a page that is secure, the browser refuses what is not.
  if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username) return undefined
  const site = url.hostname.replace(/^(www|m)\./, '')
  const player = youtube(url, site) ?? vimeo(url, site)
  if (player) return { kind: 'frame', address: player, site }
  const kind = /\.(mp4|m4v|webm|ogv)$/i.test(url.pathname) ? 'file' : 'page'
  return { kind, address: url.href, site }
}

function youtube(url: Address, site: string): string | undefined {
  const [first, second] = url.pathname.split('/').slice(1)
  const id =
    site === 'youtu.be'
      ? first
      : site !== 'youtube.com' && site !== 'youtube-nocookie.com'
        ? undefined
        : first === 'watch'
          ? url.searchParams.get('v')
          : ['embed', 'live', 'shorts'].includes(first ?? '')
            ? second
            : undefined
  if (!id || !/^[\w-]{11}$/.test(id)) return undefined
  const start = secondsOf(url.searchParams.get('t') ?? url.searchParams.get('start') ?? '')
  return playerOf(`${videoSites.youtube}/embed/${id}`, { rel: '0', ...(start > 0 && { start: `${start}` }) })
}

/** `90`, `90s` or `1m30s`. */
function secondsOf(written: string): number {
  const [, hours = 0, minutes = 0, seconds = 0] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(written) ?? []
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)
}

function vimeo(url: Address, site: string): string | undefined {
  if (site !== 'vimeo.com' && site !== 'player.vimeo.com') return undefined
  // One that is not in its lists has another part, without which it is not seen.
  const [, id, inPath] = /^\/(?:video\/|channels\/[^/]+\/)?(\d+)(?:\/(\w+))?\/?$/.exec(url.pathname) ?? []
  if (!id) return undefined
  const key = url.searchParams.get('h') ?? inPath
  return playerOf(`${videoSites.vimeo}/video/${id}`, { ...(key && { h: key }), dnt: '1' })
}

/** It has already been pressed: it does not have to be pressed again there. */
const playerOf = (address: string, options: Record<string, string>): string =>
  `${address}?${Object.entries({ ...options, autoplay: '1' })
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&')}`
