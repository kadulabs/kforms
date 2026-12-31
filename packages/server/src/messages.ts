// What the server writes to people. What it writes in the terminal is next to what checks it.

const link = (publicUrl: string, slug: string) => `${publicUrl}/manage/${slug}`

export interface Notice {
  /** Who receives it. */
  name: string
  slug: string
  title: string
  pending: number
  /** Who has chosen it. */
  owner: string
  isOwner: boolean
}

/** What says that something has arrived, and not what: it would stay in a mailbox, where nobody decides who reads it. */
export function noticeOf(
  { name, slug, title, pending, owner, isOwner }: Notice,
  institution: string,
  publicUrl: string,
) {
  const many = pending.toLocaleString('es-ES')
  const isOne = pending === 1
  const members = `${link(publicUrl, slug)}/members`
  return {
    subject: isOne ? `Respuesta nueva en «${title}»` : `${many} respuestas nuevas en «${title}»`,
    text: [
      `Hola, ${name}:`,
      `${isOne ? 'Ha llegado una respuesta' : `Han llegado ${many} respuestas`} a «${title}».`,
      `Para leer${isOne ? 'la' : 'las'}, entra en:\n${link(publicUrl, slug)}`,
      isOwner
        ? `Te avisamos porque lo has elegido. Para no recibir estos correos, quita tu aviso en:\n${members}`
        : `Te avisamos porque lo ha elegido ${owner}. Para no recibir estos correos, pídele que quite tu aviso.`,
      `Si llegan muchas seguidas, van juntas en un solo correo cada cuarto de hora.`,
      institution,
    ].join('\n\n'),
  }
}

export const trialEmail = (institution: string, publicUrl: string) => ({
  subject: 'Correo de prueba de Kadu Forms',
  text: [`Si lees esto, Kadu Forms ya puede enviar correos.`, `${institution}\n${publicUrl}`].join('\n\n'),
})
