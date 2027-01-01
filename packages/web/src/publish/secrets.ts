import { type Form, simplified } from '@kaduforms/core'
import { whereInPage } from './mistakes.ts'

/** A question that seems to ask for what nobody should write in a form. */
export interface AsksForSecret {
  label: string
  where: string
  part: string
}

// Without accents and in lower case, in the languages in which a form is usually written here. `Clave` is also the one of a
// subject or of a word, so it needs something else beside it.
const secrets = [
  /\b(contrasenas?|contrasenyes|contrasenya|contrasinal|contrasinais|pasahitz\p{L}*)\b/u,
  /\b(passwords?|passwd|passcodes?|passphrases?)\b/,
  /^\W*(claves?|chaves?|claus?)\W*$/,
  /\b(tu|su|mi|a tua|la teva) (clave|chave|clau)\b/,
  /\bclaves? (actual|nueva|antigua|personal|secreta|privada|de acceso|de entrada|de usuario|de firma|de la cuenta|de tu|de su|del correo|del banco)\b/,
  /\b(chave|clau) (de acceso|d.acces|persoal|personal)\b/,
  /\b(cvv|cvc)\b/,
  /\b(codigo|codi) (de|del) (verificacio|verificacion|verificacions|sms|banco)\b/,
  /\bverification code\b/,
]
/** In lower case it is something else: the ones that are pinned. */
const pin = /\bPIN\b/

const isSecret = (label: string) =>
  pin.test(label) || secrets.some((secret) => secret.test(simplified(label)))

/** What it explains is not looked at: it can be saying that nobody writes it there. */
export const secretsAskedIn = (form: Form): AsksForSecret[] =>
  form.pages.flatMap((page) =>
    page.blocks.flatMap((block) =>
      block.questions.flatMap((question) => {
        const part = question.id
        if (isSecret(question.label)) return [{ label: question.label, where: whereInPage(form, page), part }]
        const inside =
          question.type === 'matrix' ? question.rows : question.type === 'table' ? question.columns : []
        const row = inside.find(({ label }) => isSecret(label))
        return row ? [{ label: row.label, where: whereInPage(form, page, block, question), part }] : []
      }),
    ),
  )
