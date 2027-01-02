const usual: Record<string, string | undefined> = {
  from: 'Vega Ruiz <vega@example.org>',
  to: 'solicitudes+ayudas@example.org',
  subject: 'Una ayuda',
  date: 'Sat, 02 Jan 2027 09:00:00 +0100',
  'message-id': '<1@example.org>',
  'content-type': 'text/plain; charset=utf-8',
}

/** As it arrives in a mailbox. A header without anything is not there. */
export const emailWith = (headers: Record<string, string | undefined> = {}, text = 'Hola.'): Buffer =>
  Buffer.from(
    [
      ...Object.entries({ ...usual, ...headers }).flatMap(([name, value]) =>
        value === undefined ? [] : [`${name}: ${value}`],
      ),
      '',
      text,
    ].join('\r\n'),
  )

interface Attached {
  name: string
  content: string | Buffer
}

/** With something attached to it. */
export const emailWithFiles = (
  headers: Record<string, string | undefined>,
  text: string,
  files: Attached[],
) =>
  emailWith(
    { ...headers, 'content-type': 'multipart/mixed; boundary=part' },
    [
      `--part\r\ncontent-type: text/plain; charset=utf-8\r\n\r\n${text}`,
      ...files.map(({ name, content }) =>
        [
          '--part',
          'content-type: application/octet-stream',
          `content-disposition: attachment; filename="${name}"`,
          'content-transfer-encoding: base64',
          '',
          Buffer.from(content).toString('base64'),
        ].join('\r\n'),
      ),
      '--part--',
    ].join('\r\n'),
  )
