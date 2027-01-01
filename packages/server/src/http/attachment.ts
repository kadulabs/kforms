import type { FastifyReply } from 'fastify'

/** It is never opened here: what it has inside would run as if it were a part of this application. */
export const asAttachment = (reply: FastifyReply, name: string): FastifyReply =>
  reply
    .type('application/octet-stream')
    .header('content-disposition', `attachment; filename*=UTF-8''${encodeName(name)}`)

/** As https://www.rfc-editor.org/rfc/rfc8187 says. */
const encodeName = (name: string) =>
  encodeURIComponent(name.toWellFormed()).replaceAll(
    /['()*]/g,
    (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`,
  )
