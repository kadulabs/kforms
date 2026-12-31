import type { Qr } from '../share/qr.ts'
import { QrImage } from '../share/qr-code.tsx'

/** How the room gets into the form. */
export interface Where {
  /** Without `https://`. */
  host: string
  /** What goes after it: the short one, if it has one. */
  name: string
  qr: Qr | undefined
}

/** It is typed looking at the wall. */
export const Address = ({ where: { host, name } }: { where: Where }) => (
  <>
    {host}/<wbr />
    <b>{name}</b>
  </>
)

export const Code = ({ where: { host, name, qr } }: { where: Where }) =>
  qr && <QrImage qr={qr} address={`${host}/${name}`} />
