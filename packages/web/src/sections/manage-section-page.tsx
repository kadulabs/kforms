import { type FormInSection, longestInSection, type ManagedSection, type SectionChange } from '@kaduforms/api'
import { isSlug, slugFrom } from '@kaduforms/core'
import { useState } from 'react'
import { Link, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import {
  allowInSection,
  changeSection,
  removeSection,
  stopAllowingInSection,
  takeOutOfSection,
} from '../api.ts'
import { described, FinishedProperty, OptionText, Property } from '../edit/fields.tsx'
import { Confirm } from '../manage/confirm.tsx'
import { FormState } from '../manage/form-state.tsx'
import { type Notice, NoticeLine, sayNext, useNotice } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { Allowlist } from '../settings/allowlist.tsx'
import { Group, useInTurn, useWhenWritten } from '../settings/group.tsx'
import { AddressField } from '../share/copy.tsx'

const text = messages.sections

const useSection = () => useLoaderData<ManagedSection>()

/** A part of the home page, for who runs the installation. What it changes is so at once. */
export function ManageSectionPage() {
  const institution = useInstitution()
  const { slug, name } = useSection()
  const [notice, setNotice] = useNotice()
  return (
    <main className="page page--list page--section">
      <title>{`${name} · ${text.title} · ${institution}`}</title>
      <Link className="back" to="/sections">
        <Icon name="back" />
        {text.title}
      </Link>
      <h1 className="toolbar__title start__title">{name}</h1>
      <div className="share-address">
        <AddressField label={text.page} value={`${location.origin}/section/${slug}`} done={text.copied} />
        <Link className="share__more" to={`/section/${slug}`}>
          {text.see}
        </Link>
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      <h2 className="visually-hidden">{messages.settings.title}</h2>
      <div className="settings">
        <div className="settings__side">
          <About />
          <Who />
        </div>
        <div className="settings__side">
          <Inside say={setNotice} />
          <Removal />
        </div>
      </div>
    </main>
  )
}

/** The changes of a group. They are refused if another section has that name or that address. */
function useChanges() {
  const { slug } = useSection()
  const { revalidate } = useRevalidator()
  const navigate = useNavigate()
  return useInTurn(async (changes: SectionChange) => {
    try {
      const changed = await changeSection(slug, changes)
      if (!changed) return undefined
      if (changed.slug === slug) await revalidate()
      else await navigate(`/sections/${changed.slug}`, { replace: true })
      return 'saved'
    } catch {
      return 'failed'
    }
  })
}

function About() {
  const { slug, name, summary, contact } = useSection()
  const { status, set } = useChanges()
  const { about } = text
  /** What is wrong with it, if it is not kept. */
  const change = async (changes: SectionChange, taken: string) =>
    (await set(changes)) === undefined ? taken : undefined
  return (
    <Group id="about" title={about.title} status={status}>
      <Finished
        id="section-name"
        label={text.name}
        help={text.nameHelp}
        value={name}
        read={(written) => written.trim().replace(/\s+/g, ' ')}
        onChange={(next) => change({ name: next }, text.nameTaken)}
      />
      <Finished
        id="section-address"
        label={about.address}
        help={about.addressHelp(location.host)}
        value={slug}
        read={(written) => (written.trim() ? slugFrom(written) : '')}
        whyNot={(next) => (isSlug(next) ? undefined : about.addressReserved)}
        onChange={(next) => change({ slug: next }, about.addressTaken)}
      />
      <Written
        id="section-summary"
        label={about.summary}
        help={about.summaryHelp}
        longest={longestInSection.summary}
        isLong
        value={summary}
        onChange={(next) => set({ summary: next })}
      />
      <Written
        id="section-contact"
        label={about.contact}
        help={about.contactHelp}
        longest={longestInSection.contact}
        value={contact}
        onChange={(next) => set({ contact: next })}
      />
    </Group>
  )
}

interface FinishedProps {
  id: string
  label: string
  help: string
  value: string
  /** As it is going to be kept. Without anything, it stays as it was. */
  read: (written: string) => string
  whyNot?: (next: string) => string | undefined
  /** It returns what is wrong with it. */
  onChange: (next: string) => Promise<string | undefined>
}

/** It is changed when it is finished: while it is written, it is not yet what it is going to be. */
function Finished({ value, read, whyNot, onChange, ...common }: FinishedProps) {
  const [written, setWritten] = useState(value)
  const [last, setLast] = useState(value)
  const [problem, setProblem] = useState<string>()
  if (value !== last) {
    setLast(value)
    setWritten(value)
  }
  const finish = async () => {
    const next = read(written) || value
    setWritten(next)
    const refused = next === value ? undefined : whyNot?.(next)
    setProblem(refused)
    if (next !== value && !refused) setProblem(await onChange(next))
  }
  return (
    <FinishedProperty
      {...common}
      value={written}
      problem={problem}
      onChange={setWritten}
      onFinish={() => void finish()}
    />
  )
}

interface WrittenProps {
  id: string
  label: string
  help: string
  longest: number
  /** It can take several lines. */
  isLong?: boolean
  value: string | undefined
  onChange: (value: string) => unknown
}

function Written({ longest, isLong = false, value, onChange, ...common }: WrittenProps) {
  const { write, keep } = useWhenWritten(onChange)
  const field = {
    ...described(common),
    className: 'input',
    maxLength: longest,
    defaultValue: value,
    onChange: ({ target }: { target: { value: string } }) => write(target.value),
    onBlur: keep,
  }
  return (
    <Property {...common}>
      {isLong ? <textarea rows={1} {...field} /> : <input type="text" {...field} />}
    </Property>
  )
}

function Who() {
  const { slug, isLimited, allowlist } = useSection()
  const { status, set } = useChanges()
  const { who } = text
  const list = (
    <Allowlist
      list={allowlist}
      empty={who.empty}
      onAdd={async (added) => (await allowInSection(slug, added)).allowlist}
      onRemove={(id) => stopAllowingInSection(slug, id)}
    />
  )
  return (
    <Group id="who" title={who.title} status={status} after={isLimited && list}>
      <div className="options" role="radiogroup" aria-labelledby="who">
        {[who.list, who.anyone].map(({ name, detail }, index) => (
          <label key={name} className="option">
            <input
              className="option__mark"
              type="radio"
              name="who"
              checked={isLimited === (index === 0)}
              onChange={() => void set({ isLimited: index === 0 })}
            />
            <OptionText name={name} description={detail} />
          </label>
        ))}
      </div>
    </Group>
  )
}

/** Its forms, also the ones that nobody can answer now. */
function Inside({ say }: { say: (notice: Notice) => void }) {
  const { slug, forms } = useSection()
  const { revalidate } = useRevalidator()
  const [leaving, setLeaving] = useState<FormInSection>()
  const { inside } = text
  const takeOut = async ({ slug: form, title }: FormInSection) => {
    await takeOutOfSection(slug, form)
    await revalidate()
    setLeaving(undefined)
    say({ text: inside.done(title) })
  }
  return (
    <section className="block" aria-labelledby="inside">
      <h3 className="block__title" id="inside">
        {inside.title}
        {forms.length > 0 && <span className="toolbar__count"> {forms.length.toLocaleString('es-ES')}</span>}
      </h3>
      {forms.length === 0 ? (
        <p className="section__none">{inside.none}</p>
      ) : (
        <ul className="members" aria-labelledby="inside">
          {forms.map((form) => (
            <li key={form.slug} className="member">
              <div className="member__who">
                <p className="member__name">
                  <Link to={`/${form.slug}`}>{form.title}</Link>
                </p>
                <p className="member__mail">{form.owner}</p>
              </div>
              <FormState state={form.state} />
              <button type="button" className="link-button member__last" onClick={() => setLeaving(form)}>
                {inside.takeOut}
                <span className="visually-hidden">{text.which(form.title)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {leaving && (
        <Confirm
          title={inside.ask(leaving.title)}
          detail={inside.detail}
          action={inside.takeOut}
          onConfirm={() => takeOut(leaving)}
          onClose={() => setLeaving(undefined)}
        />
      )}
    </section>
  )
}

function Removal() {
  const { slug, name, forms } = useSection()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const { remove } = text
  const removeIt = async () => {
    await removeSection(slug)
    sayNext({ text: remove.done(name) })
    await navigate('/sections')
  }
  const question = isAsking && (
    <Confirm
      isFinal
      title={remove.ask(name)}
      detail={remove.askDetail(forms.length)}
      action={remove.action}
      onConfirm={removeIt}
      onClose={() => setIsAsking(false)}
    />
  )
  return (
    <section className="block block--removal" aria-labelledby="remove">
      <h3 className="block__title" id="remove">
        {remove.title}
      </h3>
      <div className="removals">
        <div className="removal">
          <div className="removal__what">
            <p>{remove.detail}</p>
          </div>
          <button type="button" className="button button--danger" onClick={() => setIsAsking(true)}>
            {remove.action}
          </button>
        </div>
      </div>
      {question}
    </section>
  )
}
