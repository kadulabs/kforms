import { findPart, remove } from './edit.ts'
import { type Block, type Form, inEveryPage, type Page } from './form.ts'
import { childrenOf, isSame, type Node, nodesOf } from './nodes.ts'
import type { Mark } from './questions/format.ts'
import type { Question } from './questions/index.ts'
import { ownerOf } from './translate.ts'
import type { InLanguage, Translations } from './translations.ts'

// How what two people have done with the same form is put together. It is looked at piece by piece: what only one of them has
// changed is as that one has left it.

/** What a text says. Without `text`, it is not there. */
export interface Written {
  text?: string | undefined
  marks?: Mark[] | undefined
  /** In a translation, what the original said. */
  from?: string | undefined
}

/** The same text, that the two of them have written. */
export interface Clash {
  /** The key of the text, such as `people.help`, with its language before if it is a translation: `en/people.help`. */
  place: string
  theirs: Written
}

export interface Merged {
  form: Form
  /** In the form they say what is written in `mine`. */
  clashes: Clash[]
  /** How many things each one of them had changed. */
  changes: { mine: number; theirs: number }
}

type Side = 'mine' | 'theirs'
type Loose = Record<string, unknown>

/**
 * `base` is what the two of them started from. What is removed by one and changed by the other stays: nobody loses what they
 * have written. Of what is not a text and the two of them have changed, one of them wins. With `theirs`, also the texts, and
 * then there are no clashes.
 */
export function merge(base: Form, mine: Form, theirs: Form, winner: Side = 'mine'): Merged {
  const clashes: Clash[] = []
  const changes = { mine: 0, theirs: 0 }

  /** The one that has changed. The two of them, if it is the same change; nothing, if it is not. */
  const changedOne = <Each>(b: Each, m: Each, t: Each): Each | undefined => {
    const [isMine, isTheirs] = [!isSame(b, m), !isSame(b, t)]
    if (isMine) changes.mine++
    if (isTheirs) changes.theirs++
    if (isMine && isTheirs) return isSame(m, t) ? m : undefined
    return isMine ? m : t
  }
  const whole = <Each>(b: Each, m: Each, t: Each): Each =>
    changedOne([b], [m], [t])?.[0] ?? (isSame(m, t) || winner === 'mine' ? m : t)
  const written = (place: string, b: Written, m: Written, t: Written): Written => {
    const one = changedOne(
      [b.text ?? '', b.marks ?? []],
      [m.text ?? '', m.marks ?? []],
      [t.text ?? '', t.marks ?? []],
    )
    if (one) return isSame(one, [m.text ?? '', m.marks ?? []]) ? m : t
    if (winner === 'theirs') return t
    clashes.push({ place, theirs: t })
    return m
  }

  const inObject = (place: string, b: Loose, m: Loose, t: Loose): Loose => {
    const next: Loose = {}
    // The format of a text goes with it.
    const seen = new Set(['format'])
    for (const name of [...Object.keys(t), ...Object.keys(m)]) {
      if (seen.has(name)) continue
      const group = together.find((each) => each.includes(name)) ?? [name]
      for (const each of group) seen.add(each)
      const inside = `${place}${name}`
      const values = [b[name], m[name], t[name]] as const
      if (textNames.has(name)) {
        const says = written(inside, saysIn(b, name), saysIn(m, name), saysIn(t, name))
        write(next, name, says)
      } else if (lists.has(name) && values.every((list) => list === undefined || Array.isArray(list))) {
        const list = inList(`${inside}.`, ...(values.map((each) => each ?? []) as Three<Item[]>))
        // Without any it is not there, if one of them does not have it.
        if (list.length > 0 || (m[name] && t[name])) next[name] = list
      } else if (byAnswer.has(name) && values.every(isObject))
        next[name] = inJumps(...(values as unknown as Three<Loose>))
      // To say which one is right and to explain it are two things, also the first time.
      else if (name === 'answerKey')
        next[name] = orNothing(inObject(`${inside}.`, ...(values.map(orBlank) as Three<Loose>)))
      else if (name === 'messages')
        next[name] = orNothing(inMessages(`${inside}.`, ...(values.map(orBlank) as Three<Loose>)))
      else if (objects.has(name) && values.every(isObject))
        next[name] = inObject(`${inside}.`, ...(values as unknown as Three<Loose>))
      else Object.assign(next, whole(pick(b, group), pick(m, group), pick(t, group)))
    }
    return withoutNothing(next)
  }
  /** A text for each answer of the question. */
  const inMessages = (place: string, b: Loose, m: Loose, t: Loose): Loose => {
    const next: Loose = {}
    for (const name of new Set([...Object.keys(t), ...Object.keys(m)]))
      next[name] = written(
        `${place}${name}`,
        { text: b[name] as string },
        { text: m[name] as string },
        {
          text: t[name] as string,
        },
      ).text
    return withoutNothing(next)
  }
  /** Its names are the answers of the question. */
  const inJumps = (b: Loose, m: Loose, t: Loose): Loose =>
    withoutNothing(
      Object.fromEntries(
        [...new Set([...Object.keys(t), ...Object.keys(m)])].map((name) => [
          name,
          whole(b[name], m[name], t[name]),
        ]),
      ),
    )

  /** The options, the rows, the columns and the days off of a question. */
  const inList = (place: string, b: Item[], m: Item[], t: Item[]): Item[] => {
    const [inBase, inMine, inTheirs] = [b, m, t].map((list) => new Map(list.map((each) => [each.id, each])))
    const next = new Map<string, Item>()
    for (const id of new Set([...inTheirs!.keys(), ...inMine!.keys(), ...inBase!.keys()])) {
      const [one, two, three] = [inBase!.get(id), inMine!.get(id), inTheirs!.get(id)]
      if (two && three) next.set(id, inObject(`${place}${id}.`, one ?? loser(two, three), two, three) as Item)
      else if (!one || stays(one, two, three)) next.set(id, (two ?? three)!)
      if (!one || !two || !three) count(one, two, three)
    }
    const ids = [b, m, t].map((list) => list.map(({ id }) => id)) as Three<string[]>
    return inTheirOrder(...ids, (id) => next.has(id)).map((id) => next.get(id)!)
  }
  /** Something that one of them has added or removed. */
  const count = (b: unknown, m: unknown, t: unknown) => {
    if (!b !== !m) changes.mine++
    if (!b !== !t) changes.theirs++
  }
  /** If the two of them have it and it was not there, it is as if it had started as the one that does not win. */
  const loser = <Each>(m: Each, t: Each) => (winner === 'mine' ? t : m)
  const inTheirOrder = (b: string[], m: string[], t: string[], isThere: (id: string) => boolean) => {
    const isMine = isMoved(b, m)
    const isTheirs = isMoved(b, t)
    if (isMine) changes.mine++
    if (isTheirs) changes.theirs++
    const isFirst = isMine && (!isTheirs || winner === 'mine')
    return (isFirst ? joinLists(b, m, t) : joinLists(b, t, m)).filter(isThere)
  }

  const inNodes = (): Pick<Form, 'pages' | 'team'> & {
    isGone: (id: string) => boolean
    onlyIn: Map<string, Side>
  } => {
    const [b, m, t] = [base, mine, theirs].map(nodesOf) as Three<Map<string, Node>>
    const next = new Map<string, Node>()
    const onlyIn = new Map<string, Side>()
    for (const id of new Set([...t.keys(), ...m.keys(), ...b.keys()])) {
      const [one, two, three] = [b.get(id), m.get(id), t.get(id)]
      if (two && three) {
        const { own: before } = one ?? loser(two, three)
        const own = inObject(`${id}.`, before as Loose, two.own as Loose, three.own as Loose)
        next.set(id, { ...three, own, parent: whole(one?.parent, two.parent, three.parent) })
        continue
      }
      count(one, two, three)
      const other = two ?? three
      if (!other) continue
      if (one) onlyIn.set(id, two ? 'mine' : 'theirs')
      if (!one || stays(one, two, three)) next.set(id, other)
    }
    // What is still there is inside something. From the inside to the outside: a question can bring its block, and it, its page.
    for (const kind of ['question', 'block'] as const)
      for (const { parent } of [...next.values()].filter((node) => node.kind === kind))
        if (!next.has(parent!)) next.set(parent!, (m.get(parent!) ?? t.get(parent!))!)
    const [firstPage] = childrenOf(t, undefined)
    if (![...next.values()].some(({ kind }) => kind === 'page')) next.set(firstPage!, t.get(firstPage!)!)

    const inside = (parent: string | undefined): Node[] => {
      const ids = [b, m, t].map((nodes) => childrenOf(nodes, parent)) as Three<string[]>
      return inTheirOrder(...ids, (id) => next.has(id) && next.get(id)!.parent === parent).map((id) =>
        next.get(id)!,
      )
    }
    const blocksIn = (page: Node) =>
      inside(page.id).map((block) => ({
        ...block.own,
        questions: inside(block.id).map(({ own }) => own as Question),
      }))
    const outer = inside(undefined)
    const pages = outer
      .filter(({ kind }) => kind === 'page')
      .map((page) => ({ ...page.own, blocks: blocksIn(page) })) as Page[]
    // There is only one. If each of them has added it, with what the two of them have put in it.
    const [team, ...others] = outer.filter(({ kind }) => kind === 'team')
    const isKnown = (id: string) => b.has(id) || m.has(id) || t.has(id)
    return {
      pages,
      ...(team && { team: { ...team.own, blocks: [team, ...others].flatMap(blocksIn) } as Page }),
      isGone: (id) => isKnown(id) && !next.has(id),
      onlyIn,
    }
  }

  const { isGone, onlyIn, ...inForm } = inNodes()

  const inTranslations = (): Translations | undefined => {
    const [b, m, t] = [base, mine, theirs].map(({ translations = {} }) => translations) as Three<Translations>
    const next: Translations = {}
    for (const language of new Set([...Object.keys(t), ...Object.keys(m)])) {
      const [one, two, three] = [b[language], m[language], t[language]]
      if (two && three) next[language] = inLanguage(language, one ?? { texts: {} }, two, three)
      else {
        count(one, two, three)
        if (!one || stays(one, two, three)) next[language] = (two ?? three)!
      }
    }
    return Object.keys(next).length > 0 ? next : undefined
  }
  const inLanguage = (language: string, b: InLanguage, m: InLanguage, t: InLanguage): InLanguage => {
    const texts: InLanguage['texts'] = {}
    for (const key of new Set([...Object.keys(t.texts), ...Object.keys(m.texts)])) {
      const owner = ownerOf(key)
      if (isGone(owner)) continue
      // Who removed what is still there also removed what it says in each language.
      const side = onlyIn.get(owner)
      const said = side
        ? toWritten((side === 'mine' ? m : t).texts[key])
        : written(
            `${language}/${key}`,
            toWritten(b.texts[key]),
            toWritten(m.texts[key]),
            toWritten(t.texts[key]),
          )
      if (said.text) texts[key] = toTranslation(said)
    }
    const { offered } = whole(pick(b, ['offered']), pick(m, ['offered']), pick(t, ['offered'])) as InLanguage
    return { ...(offered && { offered }), texts }
  }

  const { pages: _b, team: _bn, translations: _bt, ...ofBase } = base
  const { pages: _m, team: _mn, translations: _mt, ...ofMine } = mine
  const { pages: _t, team: _tn, translations: _tt, ...ofTheirs } = theirs
  const card = inObject('', ofBase, ofMine, ofTheirs) as Omit<Form, 'pages' | 'team' | 'translations'>
  const translations = inTranslations()
  return { form: { ...card, ...inForm, ...(translations && { translations }) }, clashes, changes }
}

type Three<Each> = [Each, Each, Each]
type Item = Loose & { id: string }

const textNames = new Set([
  'title',
  'summary',
  'description',
  'responsible',
  'audience',
  'contact',
  'purpose',
  'retention',
  'label',
  'help',
  'moreHelp',
  'message',
  'lowLabel',
  'highLabel',
  'unit',
  'rowName',
  'alt',
  'transcript',
  'explanation',
  'guide',
  'meaning',
  'text',
])
const lists = new Set([
  'options',
  'rows',
  'columns',
  'daysOff',
  'requestStates',
  'documents',
  'letters',
  'passages',
])
/** What there is for each answer of a question, or for each one of its rows. */
const byAnswer = new Set(['goTo', 'right'])
const objects = new Set(['look', 'banner', 'logo', 'image', 'video'])
/** With one of each person they would say nothing: the size of an image, or the name of a document, is the one of its file. */
const together = [
  ['sha256', 'width', 'height', 'name', 'size'],
  ['theme', 'color', 'backdrop'],
]

const withoutNothing = (from: Loose): Loose =>
  Object.fromEntries(Object.entries(from).filter(([, value]) => value !== undefined))
const isObject = (value: unknown) => typeof value === 'object' && value !== null && !Array.isArray(value)
const orBlank = (value: unknown) => value ?? {}
const orNothing = (from: Loose) => (Object.keys(from).length > 0 ? from : undefined)
const pick = (from: object, names: string[]): Loose =>
  Object.fromEntries(names.map((name) => [name, (from as Loose)[name]]))

const saysIn = (from: Loose, name: string): Written => ({
  text: from[name] as string | undefined,
  marks: (from['format'] as Record<string, Mark[]> | undefined)?.[name],
})
/** The format of a text goes with its text. */
function write(to: Loose, name: string, { text, marks }: Written): void {
  const { [name]: _, ...others } = (to['format'] ?? {}) as Record<string, Mark[]>
  const format = marks?.length ? { ...others, [name]: marks } : others
  to[name] = text
  to['format'] = Object.keys(format).length > 0 ? format : undefined
}
const toWritten = (translation: InLanguage['texts'][string] | undefined): Written => ({
  text: translation?.text,
  marks: translation?.format,
  from: translation?.from,
})
const toTranslation = ({ text = '', marks, from }: Written): InLanguage['texts'][string] => ({
  text,
  ...(marks?.length && { format: marks }),
  ...(from !== undefined && { from }),
})

/** One of them has removed it. It is still there if the other one has changed it. */
const stays = (before: unknown, mine: unknown, theirs: unknown) => {
  const other = mine ?? theirs
  return other !== undefined && !isSame(before, other)
}

/** What was already there is not in the order in which it was. */
const isMoved = (before: string[], after: string[]) => {
  const [were, are] = [new Set(before), new Set(after)]
  return !isSame(
    before.filter((id) => are.has(id)),
    after.filter((id) => were.has(id)),
  )
}

/**
 * The first one, with what only is in the other one after what it has before there. What the first one adds goes before, and
 * what the other one adds at the end is still at the end.
 */
function joinLists(before: string[], first: string[], other: string[]): string[] {
  const next = [...first]
  const isNew = (id: string | undefined) => id !== undefined && !before.includes(id) && !other.includes(id)
  const lastKnown = other.findLastIndex((id) => before.includes(id) || first.includes(id))
  for (const [index, id] of other.entries()) {
    if (next.includes(id)) continue
    const previous = other.slice(0, index).findLast((each) => next.includes(each))
    let place = previous === undefined ? 0 : next.indexOf(previous) + 1
    while (isNew(next[place])) place++
    next.splice(index > lastKnown ? next.length : place, 0, id)
  }
  return next
}

/** Where a text is: the languages have a `/`, and the parts of a key, a dot. */
function read(place: string) {
  const [language, key] = place.includes('/') ? place.split('/', 2) : [undefined, place]
  const owner = ownerOf(key!)
  return { language, key: key!, owner, path: (owner ? key!.slice(owner.length + 1) : key!).split('.') }
}

/** The part of a form where a text is. Nothing, for the ones of the form itself. */
export const partOfPlace = (place: string): string | undefined => read(place).owner || undefined

/** What a text says. Nothing if the form does not have that place, such as the help of a question that has been removed. */
export function readText(form: Form, place: string): Written | undefined {
  const { language, key, owner, path } = read(place)
  const found = owner ? findPart(form, owner) : undefined
  if (owner && !found) return undefined
  if (language) {
    const inLanguage = form.translations?.[language]
    return inLanguage && toWritten(inLanguage.texts[key])
  }
  let inside: unknown = found?.part ?? form
  for (const name of path.slice(0, -1))
    inside = Array.isArray(inside)
      ? (inside as Item[]).find(({ id }) => id === name)
      : (inside as Loose | undefined)?.[name]
  // Of an image that is only decoration nothing is said.
  const isThere = inside !== undefined && !(path.at(-1) === 'alt' && (inside as Loose)['decorative'])
  return isThere ? saysIn(inside as Loose, path.at(-1)!) : undefined
}

/** The form with another thing in one of its texts. The same one if it does not have that place. */
export function writeText(form: Form, place: string, said: Written): Form {
  if (!readText(form, place)) return form
  const { language, key, owner, path } = read(place)
  if (language) {
    const inLanguage = form.translations![language]!
    const { [key]: _, ...others } = inLanguage.texts
    const texts = said.text ? { ...inLanguage.texts, [key]: toTranslation(said) } : others
    return { ...form, translations: { ...form.translations, [language]: { ...inLanguage, texts } } }
  }
  const inPlace = (inside: unknown, [name, ...rest]: string[]): unknown => {
    if (Array.isArray(inside))
      return (inside as Item[]).map((each) => (each.id === name ? inPlace(each, rest) : each))
    const next = { ...(inside as Loose) }
    if (rest.length > 0) next[name!] = inPlace(next[name!], rest)
    else write(next, name!, said)
    return withoutNothing(next)
  }
  if (!owner) return inPlace(form, path) as Form
  const ofPart = <Each extends Page | Block | Question>(part: Each): Each =>
    part.id === owner ? (inPlace(part, path) as Each) : part
  return inEveryPage(form, (page) => ({
    ...ofPart(page),
    blocks: page.blocks.map((block) => ({ ...ofPart(block), questions: block.questions.map(ofPart) })),
  }))
}

/** With what the other one has written in each text that the two of them have changed: what everybody has until one is chosen. */
export const withTheirs = (form: Form, clashes: Clash[]): Form =>
  clashes.reduce((next, { place, theirs }) => writeText(next, place, theirs), form)

/** The clashes that there still are: what is not there any more, or says the same, does not have to be decided. */
export const stillClashing = <Each extends Clash>(form: Form, clashes: Each[]): Each[] =>
  clashes.filter(({ place, theirs }) => {
    const mine = readText(form, place)
    return mine && !isSame([mine.text ?? '', mine.marks ?? []], [theirs.text ?? '', theirs.marks ?? []])
  })

/** What somebody else has removed, again where it was, with its translations. `before` still had it. */
export const putBack = (form: Form, before: Form, id: string): Form =>
  merge(remove(before, id), before, form, 'theirs').form

/** What is different, by the identifier of each page, block or question. What is of the whole form has a `/` before. */
export function touchedIn(before: Form, after: Form): string[] {
  const [were, are] = [nodesOf(before), nodesOf(after)]
  const ids = [...new Set([...were.keys(), ...are.keys()])]
  const isMovedIn = (parent: string | undefined) => isMoved(childrenOf(were, parent), childrenOf(are, parent))
  const {
    pages: _b,
    team: _before,
    quiz: quizBefore,
    request: requestBefore,
    requestStates: statesBefore,
    letters: lettersBefore,
    look: lookBefore,
    translations: languagesBefore,
    ...cardBefore
  } = before
  const {
    pages: _a,
    team: _after,
    quiz,
    request,
    requestStates,
    letters,
    look,
    translations,
    ...card
  } = after
  const ofForm: [string, boolean][] = [
    ['/card', !isSame(cardBefore, card)],
    ['/quiz', !isSame(quizBefore, quiz)],
    ['/request', !isSame([requestBefore, statesBefore], [request, requestStates])],
    ['/letters', !isSame(lettersBefore, letters)],
    ['/look', !isSame(lookBefore, look)],
    ['/languages', !isSame(languagesBefore, translations)],
    [
      '/order',
      [undefined, ...ids].some(isMovedIn) || ids.some((id) => isElsewhere(were.get(id), are.get(id))),
    ],
  ]
  return [
    ...ofForm.filter(([, isTouched]) => isTouched).map(([name]) => name),
    ...ids.filter((id) => !isSame(were.get(id)?.own, are.get(id)?.own)),
  ]
}
const isElsewhere = (before: Node | undefined, after: Node | undefined) =>
  Boolean(before && after && before.parent !== after.parent)
