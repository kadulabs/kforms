// The words that say what is being asked. In Spanish and in the other languages of the interface, except in Basque, that has other rules:
// what is in Basque is known by its numbers, its squares and its question marks.

/** Without accents or capital letters, to compare. */
export const bare = (text: string): string =>
  text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().trim()

const choose = '(?:marc|elig|escog|selec|senal|indic|tri|mark|tick|choose|check)'
const few = '(?:\\d|dos|tres|cuatro|cinco|two|three|four|five)'

/** More than one can be marked. */
export const several = new RegExp(
  [
    `${choose}\\w*[^.?]{0,50}\\b(?:vari[oa]s|varie?s|todas?|todos|totes|mas de un[oa]|mes d.un[a]?|${few}|all|several)\\b`,
    'respuestas? multiples?|(?:seleccion|eleccion|opcion|resposta|seleccio) multiple',
    'varias (?:opciones|respuestas)|mas de una (?:opcion|respuesta)',
    'all that apply|more than one',
    `(?:maximo|como mucho|hasta|maxim|up to) (?:de )?${few}\\b(?! ?(?:palabras|lineas|caracteres|anos|words))`,
  ].join('|'),
)

/** Only one can be marked. */
export const single = new RegExp(
  [
    `${choose}\\w*[^.?]{0,30}\\b(?:un[oa]?|una sola|one)\\b(?! o (?:mas|varias))`,
    '(?:respuesta|resposta|opcion) unica|una sola (?:opcion|respuesta)|only one|select one',
  ].join('|'),
)

/** What a question can only have one of. */
export const exclusive =
  /^(?:[^a-z]*)(?:cuant[oa]s?|cual (?:es|fue|seria|ha sido)|con que frecuencia|cada cuanto|como|hasta que punto|en que medida|sexo|genero|edad|how (?:often|much|many|old)|amb quina frequencia|quant[a-z]*)\b/

/** What begins a question that is not of yes or no. Before it there can be a preposition. */
export const interrogative =
  /^[^a-z]*(?:(?:y|pero|entonces|and|i) )?(?:(?:a|ante|de|del|en|con|por|para|desde|hasta|sobre|segun|amb|per|in|on|at|for|with|to) )?(?:que|cual(?:es)?|como|cuando|a?donde|quien(?:es)?|cuant[oa]s?|cada cuanto|what|which|how|when|where|who|whose|why|quin[as]?|quines|com|quan|on|qui|quants?|quantes|cal|cales|cando|onde|quen|canto|cantos|cantas|indi[cq]\w*|dinos|dime|escribe|valora|describe|explica)\b/

export const yes = /^(?:si|yes|bai)$/
export const no = /^(?:no|non|ez)$/

export const order =
  /\borden(?:a|e|ar|alos|alas)?\b(?! (?:de|del) (?:compra|trabajo|dia))|\bnumera\b|\bpor orden\b|\brank\b/
export const recommend = /recom/
/** The boxes of a day. */
export const partOfDay = /^(?:d(?:ia)?|m(?:es)?|a(?:no)?|day|month|year)$/
export const aFile =
  /^(?:adjunt|sube\b|anexa|aporta\b|puja\b|achega\b|upload|attach)|\b(?:adjunta|adjuntar|adjunte)\b/
export const email = /\b(?:correos?|e-?mail|correu)\b/
/** What says who somebody is, when it is asked with little more than its name. */
export const ofSomebody = [
  ['phone', /\b(?:telefonos?|movil|telefon|mobil|phone|mobile)\b/],
  ['identity', /\b(?:dni|nif|nie|documento (?:nacional )?de identidad|document d.identitat)\b/],
  ['postcode', /\b(?:codigo postal|codi postal|postcode|zip code)\b/],
  ['iban', /\biban\b|\b(?:cuenta bancaria|numero de cuenta|compte bancari|conta bancaria)\b/],
  ['web', /\b(?:pagina|sitio|direccion) web\b|\bpagina web\b|\bwebsite\b|^(?:web|url)\b/],
] as const
/** Then it is not only that, or it is of a company, that has another kind of number. */
export const andMore =
  /\b(?:y|e|i|and) (?!letra\b)\w|\b(?:nombre|apellidos?|correos?|e-?mail|direccion postal|cif|empresa|entidad|extension|marca|modelo)\b/
export const passport = /\bpas+aporte?\b|\bpassport\b/
export const asksToWrite =
  /\b(?:cual es|cual seria|escrib|indi[cq]|dinos|dejan|deja|pon|quin es|what is|write)/
export const date = /\bfecha\b|\bque dia\b(?! de la semana)|\bnaciste\b|\bdata de\b|\bdate of\b|\bquin dia\b/
/** Without it, what comes next cannot be done. To want some news is not this. */
export const accepts =
  /\b(?:he leido|acepto|declaro|me comprometo|he llegit|accepto|em comprometo|lin e|comprometome|irakurri|onartzen|i (?:have read|accept|agree|declare))\b/
/** What somebody can say no to. */
export const permits =
  /\b(?:autorizo|consiento|doy mi|autoritzo|consento|baimena|i (?:authori[sz]e|consent|give))\b/
/** Not how many hours. */
export const time = /^[^a-z]*(?:la )?hora(?: |$|:)|\b(?:a )?que hora\b|\bwhat time\b|\ba quina hora\b/
export const amount =
  /^[^a-z]*(?:cuant[oa]s|edad\b|que edad|numero de (?:personas|asistentes|horas|dias|veces|hij|alumn|plazas)|how many|quants|quantes|cantos|cantas)/
export const long =
  /por que|explic|describ|coment|observac|sugerenc|suggeri|sugesti|opini|motivo|detall|razon|justific|propuesta|mejora|millora|anadir|cuentanos|resum|que (?:mas|menos|mejor|peor|te ha|le ha|cosas)|why\b/
export const short =
  /\b(?:nombre|apellidos?|dni|nif|nie|telefono|movil|codigo|direccion|domicilio|localidad|municipio|provincia|titulacion|grado|asignatura|curso|departamento|facultad|universidad|expediente|matricula|cargo|puesto|empresa|entidad|centro|name|nom|cognoms|apelidos)\b/

/** What asks for something without a question mark. */
export const orders =
  /^(?:adjunt[ae]|anex[ae]|describ[ae]|escrib[ae]|expli[cq]\w+|indi[cq]\w+|ordena|puntu[ae]|sube|valor[ae]|puja|achega|describe|explain|rate|upload)\b/

/** What a form asks everybody. It is enough to have its name, without any sign or room. */
export const usualName =
  /^(?:(?:tu |su |primer |segundo |n(?:um(?:ero)?|[º°.])\.? ?(?:del? )?)?(?:nombre|apellidos?|dni|nif|nie|telefono|movil|codigo postal|iban|cuenta bancaria|pagina web|correo electronico|e-?mail)\b(?! (?:es|son|que)\b)|fecha de (?:nacimiento|inicio|fin|alta)\b|(?:direccion|domicilio|localidad|municipio|poblacion|provincia|titulacion|departamento|facultad|cargo|empresa|nom|cognoms|primer cognom|segon cognom|nome|apelidos|primeiro apelido|segundo apelido|name|surname)(?=\s*(?:$|[(:,/])))/

/** What somebody declares, and not an answer. */
export const statement = /^(?:declar|autoriz|acepto|al firmar|expon|se compromet|manifiest)/

/** Only for who has answered something before. */
export const condition =
  /^[^a-z]*(?:en caso (?:afirmativo|negativo|contrario|de)|en cas (?:afirmatiu|negatiu)|si (?:has|ha|tu|su|la|es|marc|contest|respond)\w* ?(?:contest|respond|marc|eleg|respuesta|anterior|afirmativ|negativ|si\b|no\b)|solo si\b|if (?:yes|no|you answered|so)\b)/

/** Where to go after an option, that is taken out of it. */
export const jump =
  /[\s(,.;:→>–—-]*(?:pas[ae]r?|ve|vaya|vete|ir|salt[ae]r?|continu[ae]r?|sigue|go|skip|vaya)\s+(?:a|to|en|con)\s+(?:la\s+)?(?:pregunta|p|question|seccion|sección|apartado|bloque|n[º°.])?\.?\s*(?:n[º°.]\s*)?\d+[\s).]*$/i

/** It must be answered. */
export const required =
  /\(?\b(?:pregunta |campo |respuesta )?(?:obligatori[oa]s?|obrigatori[oa]|required)\b\)?/
export const aboutRequired =
  /\*.*(?:obligatori|obrigatori|required)|(?:obligatori|obrigatori|required)\w*.*\*/

/** «Other», with room to say which one. */
export const other = /^(?:otr[oa]s?|altr[ea]s?|outr[oa]s?|other|beste)\b/
export const whichOne = /\b(?:especific|indic|cual|quin|specify|which|digalo|escrib)/

/** What names a form, to find its title among what is above. */
export const aForm =
  /encuesta|cuestionario|formulario|solicitud|inscripcion|ficha|evaluacion|valoracion|registro|peticion|impreso|enquesta|questionari|enquisa|survey|questionnaire|form\b/

/** What names a part of a form. */
export const aPart =
  /^(?:bloque|seccion|parte|apartado|modulo|bloc|seccio|section|part)\s+(?:\d+|[ivx]+|[a-z])\b/
