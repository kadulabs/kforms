import { type Form, over, toWrite } from '@kaduforms/core'

// How the emails to who answers look, with the colours of the form. What has no look is only text: see `messages.ts`.

export interface EmailPage {
  language: string
  subject: string
  /** What some programs show next to the subject. */
  preview?: string | undefined
  institution: string
  title: string
  image: EmailImage | undefined
  colour: string
  /** What goes under the title, and then before the button. In HTML, as all the rest of what follows. */
  lead: string
  before?: string
  /** Without it, what has to be pressed is in `before`. */
  button?: EmailButton
  /** What is written small at the end. */
  notes: string[]
}

interface EmailButton {
  says: string
  address: string
  under?: string | undefined
  otherwise: string
}

interface EmailImage {
  address: string
  alt: string
}

/** The one over the title, if it is wide: here it cannot be cut, and another one would take all the window. */
export function imageOf({ look }: Pick<Form, 'look'>, publicUrl: string): EmailImage | undefined {
  const { banner, cover } = look ?? {}
  if (!banner || cover === 'title' || banner.width < 2 * banner.height) return undefined
  return {
    address: `${publicUrl}/api/images/${banner.sha256}`,
    alt: banner.decorative ? '' : (banner.alt ?? ''),
  }
}

const signs: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
export const escaped = (text: string) => text.replaceAll(/[&<>"]/g, (sign) => signs[sign]!)
/** What goes between `**` is the most important. */
/** With the lines that somebody has written. */
export const inLines = (text: string) => escaped(text).replaceAll('\n', '<br>')
/** What somebody has written, apart from what the university says. */
export const quoted = (text: string, colour = '#555a66') =>
  `<p style="margin:0;padding:2px 0 2px 12px;border-left:3px solid #cfd3db;color:${colour}">${inLines(text)}</p>`

export const withBold = (text: string) => escaped(text).replaceAll(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
export const withoutBold = (text: string) => text.replaceAll('**', '')

const font = `system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`
export const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"'
export const linkTo = (address: string, says: string, colour: string) =>
  `<a href="${escaped(address)}" style="color:${toWrite(colour)}">${escaped(says)}</a>`

/** With tables, and each style in its place: many programs of email do not know anything more modern. */
export function emailPage(page: EmailPage): string {
  const { language, subject, preview, institution, title, image, colour, lead, before = '', notes } = page
  const top = image ? '' : `border-top:4px solid ${colour};`
  return `<!doctype html>
<html lang="${escaped(language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escaped(subject)}</title>
<style>
@media (max-width: 480px) {
  .mail { padding: 0 !important }
  .card { border-left: 0 !important; border-right: 0 !important }
  .part { padding-left: 16px !important; padding-right: 16px !important }
  .press { display: block !important }
}
</style>
</head>
<body style="margin:0;background:#f2f3f6">
${preview ? `<div style="display:none;max-height:0;overflow:hidden">${escaped(preview)}</div>` : ''}
<table ${table} width="100%" style="background:#f2f3f6"><tr><td class="mail" align="center" style="padding:24px 16px">
<table class="card" ${table} width="100%" style="max-width:600px;border:1px solid #cfd3db;${top}background:#ffffff;font-family:${font};font-size:16px;line-height:24px;color:#1a1c22;text-align:left">
${
  image
    ? `<tr><td style="border-bottom:1px solid #cfd3db;font-size:0;line-height:0"><img src="${escaped(image.address)}" width="600" alt="${escaped(image.alt)}" style="display:block;width:100%;height:auto;border:0"></td></tr>`
    : ''
}
<tr><td class="part" style="padding:20px 28px 0">
<p style="margin:0;font-size:14px;line-height:20px;font-weight:600;color:#555a66">${escaped(institution)}</p>
<h1 style="margin:2px 0 0;font-size:24px;line-height:30px;font-weight:700">${escaped(title)}</h1>
${lead}
</td></tr>
${before}${page.button ? buttonIn(page.button, colour) : ''}<tr><td class="part" style="padding:20px 28px 24px">
<table ${table} width="100%"><tr><td style="padding-top:14px;border-top:1px solid #e2e5ea;font-size:13px;line-height:19px;color:#555a66">
${notes.map((note, index) => `<p style="margin:0${index > 0 ? ';padding-top:6px' : ''}">${note}</p>`).join('\n')}
</td></tr></table>
</td></tr>
</table>
</td></tr></table>
</body>
</html>
`
}

function buttonIn({ says, address, under, otherwise }: EmailButton, colour: string): string {
  // It can be cut after these signs, if it does not fit.
  const shown = escaped(address.replace(/^https?:\/\//, '')).replaceAll(/[/?]/g, '$&<wbr>')
  return `<tr><td class="part" style="padding:20px 28px 0">
<table class="press" ${table}><tr><td style="border-radius:3px;background:${colour}"><a class="press" href="${escaped(address)}" style="display:inline-block;padding:11px 28px;border:1px solid ${colour};border-radius:3px;font-size:16px;line-height:20px;font-weight:600;text-align:center;text-decoration:none;color:${over(colour)}">${escaped(says)}</a></td></tr></table>
${under ? `<p style="margin:0;padding-top:10px">${under}</p>` : ''}
<p style="margin:0;padding-top:6px;font-size:14px;line-height:20px;color:#555a66">${escaped(otherwise)}<br><a href="${escaped(address)}" style="color:${toWrite(colour)};overflow-wrap:anywhere">${shown}</a></p>
</td></tr>
`
}
