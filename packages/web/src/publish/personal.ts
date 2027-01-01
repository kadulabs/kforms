import { type Form, isOfSomebody, questionsOf, simplified } from '@kaduforms/core'

/** Of a person, in the languages in which a form is usually written here. Without accents and in lower case. */
const personal = [
  // Alone: «Nombre de la actividad» is not of anybody.
  /^\W*(tu |su |el teu |o teu |zure |your )?(nombre|nom|nome|izena|name)\W*$/,
  /\b(apellidos?|cognoms?|apelidos?|abizen\p{L}*|surnames?|last name|first name|full name|nombre completo)\b/u,
  /\b(dni|nif|nie|nia|niu|pasaporte|passaport|pasaportea|passport)\b/,
  /\b(telefonos?|telefons?|telefono\p{L}*|telephone|phone|movil|mobil)\b/u,
  /\b(domicilio|domicili|enderezo|helbide\p{L}*|home address|direccion postal|adreca postal)\b/u,
  /\b(fecha de nacimiento|data de naixement|data de nacemento|jaiotze\p{L}*|date of birth|birthday|edad|edat|idade|adina|age)\b/u,
]
const isPersonal = (label: string) => personal.some((words) => words.test(simplified(label)))

/** The questions that ask for something of who answers: for what they are, or for what their words say. */
export const personalIn = ({ pages }: Pick<Form, 'pages'>): string[] =>
  questionsOf(pages)
    .filter(
      (question) =>
        isOfSomebody(question) ||
        isPersonal(question.label) ||
        (question.type === 'table' && question.columns.some(({ label }) => isPersonal(label))),
    )
    .map(({ label }) => label)

const isSaid = (text: string | undefined) => Boolean(text?.trim())

/** What is not said of its data. */
export function notSaidOf({ purpose, retention }: Pick<Form, 'purpose' | 'retention'>) {
  if (isSaid(purpose)) return isSaid(retention) ? undefined : 'retention'
  return isSaid(retention) ? 'purpose' : 'both'
}
