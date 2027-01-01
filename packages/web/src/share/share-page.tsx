import type { Draft, InvitationTable, ManagedForm, PublishedDraft } from '@kaduforms/api'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { createShort } from '../api.ts'
import { InviteBlock } from '../invite/invite-block.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import { AddressField } from './copy.tsx'
import { Embed } from './embed.tsx'
import { PrefilledLink } from './prefilled-link.tsx'
import { qrOf } from './qr.ts'
import { QrCode } from './qr-code.tsx'
import { addressOf } from './share-address.tsx'
import { TemplateLink } from './template-link.tsx'

const text = messages.share

export interface OpenedShare {
  draft: Draft
  invitations: InvitationTable
}

/** The ways to take a form to who has to answer it. */
export function SharePage() {
  const institution = useInstitution()
  const { title, state } = useManagedForm()
  const { draft, invitations } = useLoaderData<OpenedShare>()
  const { published } = draft
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      {state === 'draft' || !published ? (
        <NotYet />
      ) : (
        <Ways published={published} invitations={invitations} />
      )}
    </main>
  )
}

function NotYet() {
  const { slug } = useManagedForm()
  return (
    <div className="block">
      <EmptyMessage icon="link" title={text.draft.title} detail={text.draft.detail}>
        <div className="message__actions">
          <Link className="button button--primary" to={`/manage/${slug}/publish`}>
            {messages.publish.publish}
          </Link>
          <Link className="button" to={`/manage/${slug}/settings`}>
            {text.draft.choose}
          </Link>
        </div>
      </EmptyMessage>
    </div>
  )
}

/** What is shared is what is published, and not what is being written. */
interface WaysProps {
  published: PublishedDraft
  invitations: InvitationTable
}

function Ways({ published, invitations }: WaysProps) {
  const { form } = published
  if (useManagedForm().isDelivered) return <WhereItIsRead published={published} />
  return (
    <>
      <WhoCanAnswer />
      <div className="settings sharing">
        <Address />
        <div className="settings__side">
          <PrefilledLink form={form} />
          <InviteBlock invitations={invitations} />
          <Paper />
        </div>
        <div className="settings__side">
          <Embed title={form.title} />
          <Room />
          <TemplateLink published={published} />
        </div>
      </div>
    </>
  )
}

/** Nobody answers it: there is only where each person reads its own. */
const WhereItIsRead = ({ published }: Pick<WaysProps, 'published'>) => (
  <>
    <div className="sharing__intro">
      <h2 className="toolbar__title">{text.title}</h2>
      <p className="page__text">{text.delivered}</p>
    </div>
    <div className="settings sharing">
      <Address />
      <div className="settings__side">
        <TemplateLink published={published} />
      </div>
    </div>
  </>
)

/** For who is not going to answer with a computer. */
function Paper() {
  const { slug, needsAccount } = useManagedForm()
  const { paper } = text
  return (
    <section className="block block--short" aria-labelledby="paper">
      <h3 className="block__title" id="paper">
        {paper.title}
      </h3>
      <div className="sharing__part">
        <p className="sharing__text">
          {paper.detail}
          {needsAccount ? paper.noCopy : paper.copy}
        </p>
        <Link className="button" to={`/manage/${slug}/share/paper`} target="_blank">
          <Icon name="print" />
          {paper.open}
          <span className="visually-hidden"> {paper.newTab}</span>
        </Link>
      </div>
    </section>
  )
}

function Room() {
  const { slug } = useManagedForm()
  const { present, room } = messages.present
  return (
    <section className="block block--short" aria-labelledby="room">
      <h3 className="block__title" id="room">
        {room.title}
      </h3>
      <div className="sharing__part">
        <p className="sharing__text">{room.detail}</p>
        <Link className="button" to={`/manage/${slug}/present`} state={{ from: `/manage/${slug}/share` }}>
          <Icon name="present" />
          {present}
        </Link>
      </div>
    </section>
  )
}

/** Who opens it may not be able to answer. It is better to know it before sharing it. */
function WhoCanAnswer() {
  const institution = useInstitution()
  const managed = useManagedForm()
  const { slug, needsAccount, isLimited, allowed } = managed
  const settings = `/manage/${slug}/settings`
  const hasList = needsAccount && isLimited
  return (
    <>
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        {!hasList && (
          <p className="page__text">
            {needsAccount ? text.account(institution) : text.anyone} <Link to={settings}>{text.change}</Link>
          </p>
        )}
      </div>
      {hasList && (
        <Warning to={settings} action={text.seeList}>
          {text.list(allowed)}
        </Warning>
      )}
      <NotNow {...managed} settings={settings} />
    </>
  )
}

function NotNow({ state, stopped, opensAt, settings }: ManagedForm & { settings: string }) {
  // It is already said under its bar, and there is nothing to do.
  if (stopped) return null
  if (state === 'scheduled')
    return (
      <Warning to={settings} action={text.changeDate}>
        {text.scheduled(atTime(new Date(opensAt!)))}
      </Warning>
    )
  return (
    state === 'closed' && (
      <Warning to={settings} action={text.open}>
        {text.closed}
      </Warning>
    )
  )
}

const Warning = ({ to, action, children }: { to: string; action: string; children: ReactNode }) => (
  <div className="notice notice--changed">
    <p>{children}</p>
    <Link className="link-button" to={to}>
      {action}
    </Link>
  </div>
)

function Address() {
  const { slug, short } = useManagedForm()
  const address = addressOf(slug)
  // It is not the short one: that way the code is the same one before and after asking for it.
  const qr = useMemo(() => qrOf(address), [address])
  return (
    <section className="block block--short block--address" aria-labelledby="address">
      <h3 className="block__title" id="address">
        {text.address.title}
      </h3>
      <div className="address">
        <div className="sharing__part">
          <AddressField label={text.address.address} value={address} done={text.copiedAddress} />
          <Short key={slug} short={short} />
        </div>
        <QrCode qr={qr!} address={`${location.host}/${slug}`} name={slug} />
      </div>
    </section>
  )
}

/** It is made only if it is asked for: there are not so many with so few letters. */
function Short({ short }: { short: string | undefined }) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [state, setState] = useState<'creating' | 'failed' | 'created'>()
  const field = useRef<HTMLInputElement>(null)
  // The button that was pressed is no longer there.
  useEffect(() => {
    if (short && state === 'created') field.current?.focus()
  }, [short, state])
  const create = async () => {
    if (state === 'creating') return
    setState('creating')
    try {
      await createShort(slug)
      await revalidate()
      setState('created')
    } catch {
      setState('failed')
    }
  }
  if (short)
    return (
      <AddressField
        label={text.address.short}
        value={addressOf(short)}
        done={text.copiedAddress}
        help={text.address.shortDetail}
        field={field}
      />
    )
  return (
    <div className="address__short">
      <h4>{text.address.short}</h4>
      <p className="sharing__text">{text.address.shortDetail}</p>
      <div role="alert">
        {state === 'failed' && <p className="notice notice--problem">{text.address.failed}</p>}
      </div>
      <button
        type="button"
        className="button"
        aria-disabled={state === 'creating' || undefined}
        onClick={() => void create()}
      >
        {text.address.create}
      </button>
    </div>
  )
}
