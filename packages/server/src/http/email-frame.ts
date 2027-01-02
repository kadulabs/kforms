import type { FastifyReply } from 'fastify'

/** An email as it is going to be received, in a frame of the page where it is written. */
export const sendInFrame = (reply: FastifyReply, html: string) =>
  reply
    .header(
      'content-security-policy',
      "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'self'",
    )
    .type('text/html; charset=utf-8')
    .send(html)
