import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { saveAs } from '../save-as.ts'
import { type Qr, toPng, toSvg } from './qr.ts'

const text = messages.share.qr

/** How it can be saved. */
export const qrFiles = [
  {
    name: 'PNG',
    detail: text.png,
    save: async (qr: Qr, name: string) => saveAs(await toPng(qr), `${name}.png`),
  },
  { name: 'SVG', detail: text.svg, save: async (qr: Qr, name: string) => saveAs(toSvg(qr), `${name}.svg`) },
]

interface Props {
  qr: Qr
  /** What is read with it, without `https://`. */
  address: string
  /** The one of its files. */
  name: string
}

export const QrImage = ({ qr, address }: Omit<Props, 'name'>) => (
  <svg className="qr__image" viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={text.of(address)}>
    <path d={qr.path} />
  </svg>
)

export const QrCode = ({ qr, address, name }: Props) => (
  <div className="qr">
    <QrImage qr={qr} address={address} />
    <div>
      <h4 id="qr">{text.title}</h4>
      <ul className="qr__files" aria-labelledby="qr">
        {qrFiles.map(({ name: kind, detail, save }) => (
          <li key={kind}>
            <button
              type="button"
              className="button"
              aria-describedby={`qr-${kind}`}
              onClick={() => void save(qr, name)}
            >
              <Icon name="download" />
              {kind}
              <span className="visually-hidden"> {text.ofQr}</span>
            </button>
            <span id={`qr-${kind}`}>{detail}</span>
          </li>
        ))}
      </ul>
    </div>
  </div>
)
