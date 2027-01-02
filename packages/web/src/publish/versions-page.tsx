import type { Draft, PastVersion, PublishedDraft, VersionHistory } from '@kaduforms/api'
import {
  areHelp,
  type ChangedHelp,
  type Form,
  helpChangesOf,
  isSame,
  questionsOf,
  saysTheSame,
} from '@kaduforms/core'
import { useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { changeHelp, saveDraft, statusOf } from '../api.ts'
import { versionTrialAddress } from '../fill/filling.ts'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { type Notice, NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { Pager } from '../manage/pager.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { longDate, shortDate } from '../when.ts'
import { ChangeList } from './change-list.tsx'
import { changesOf } from './changes.ts'
import { HelpDifferences } from './help-differences.tsx'
import { PreviewFrame } from './preview-page.tsx'

const text = messages.versions

export interface OpenedVersions {
  history: VersionHistory
  draft: Draft
}

const failed: Notice = { text: messages.confirm.failed, isProblem: true }

/** All that has been published, with what changed each time, to take the form back to one of them. */
export function VersionsPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { history, draft } = useLoaderData<OpenedVersions>()
  const { total, page, pageSize, versions, before } = history
  const { published } = draft
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useNotice()
  const [toRecover, setToRecover] = useState<PastVersion>()
  const pending = published ? changesOf(published.form, draft.form, 0).length : 0
  // What has been recovered and not changed is not lost: it is still here.
  const isLosing = pending > 0 && !versions.some(({ form }) => isSame(form, draft.form))

  const recover = async ({ version, form }: PastVersion) => {
    const saved = await saveDraft(slug, form, draft.revision)
    if (typeof saved === 'number' && saved !== 409) throw new Error(`The server has answered ${saved}`)
    await revalidate()
    setToRecover(undefined)
    if (typeof saved === 'number') return setNotice({ text: text.changed, isProblem: true })
    const isInUse = version === published?.version
    setNotice({
      text: text.recovered(version, isInUse),
      undo: async (say) => {
        const undone = await saveDraft(slug, draft.form, saved.revision).catch(() => 0)
        await revalidate()
        say(
          typeof undone !== 'number'
            ? { text: text.undone }
            : undone === 409
              ? { text: text.changedAfter, isProblem: true }
              : failed,
        )
      },
    })
  }
  const undoHelp = async ({ version }: PastVersion, changes: ChangedHelp[]) => {
    try {
      const texts = changes.map(({ place, before: said }) => ({
        place,
        text: said.text ?? '',
        marks: said.marks ?? [],
      }))
      const { isInDraft } = await changeHelp(slug, { version, texts })
      await revalidate()
      setNotice({
        text: isInDraft ? text.helpUndone : `${text.helpUndone} ${messages.doubts.changing.notInDraft}`,
      })
    } catch (error) {
      if (statusOf(error) !== 409) return setNotice(failed)
      await revalidate()
      setNotice({ text: messages.doubts.changing.changed, isProblem: true })
    }
  }

  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}/publish`}>
        <Icon name="back" />
        {text.back}
      </Link>
      <h2 className="toolbar__title versions__title">
        {text.title}
        {total > 0 && <span className="toolbar__count"> {total.toLocaleString('es-ES')}</span>}
      </h2>
      <NoticeLine notice={notice} say={setNotice} />
      {pending > 0 && (
        <p className="versions__pending">
          {text.pending(pending)} <Link to={`/manage/${slug}/publish`}>{text.toPublish}</Link>
        </p>
      )}
      {total === 0 ? (
        <EmptyMessage icon="draft" {...text.empty} />
      ) : (
        <ol className="versions" reversed start={versions[0]!.version}>
          {versions.map((version, index) => (
            <li key={version.version}>
              <One
                version={version}
                before={versions[index + 1]?.form ?? before?.form}
                published={published?.form}
                isInUse={version.version === published?.version}
                isInDraft={isSame(version.form, draft.form)}
                {...(!isSame(version.form, draft.form) && {
                  onRecover: () =>
                    isLosing ? setToRecover(version) : void recover(version).catch(() => setNotice(failed)),
                })}
                onUndo={(changes) => void undoHelp(version, changes)}
              />
            </li>
          ))}
        </ol>
      )}
      <Pager
        label={text.pages}
        page={page}
        pageSize={pageSize}
        total={total}
        pageAt={(other) => `/manage/${slug}/versions${other > 1 ? `?page=${other}` : ''}`}
      />
      {toRecover && (
        <Confirm
          title={text.ask.title(toRecover.version)}
          detail={text.ask.detail(pending)}
          action={text.recover}
          onConfirm={() => recover(toRecover)}
          onClose={() => setToRecover(undefined)}
        />
      )}
    </main>
  )
}

interface OneProps {
  version: PastVersion
  /** What the one before said. Nothing if it is the first one. */
  before: Form | undefined
  published: Form | undefined
  isInUse: boolean
  isInDraft: boolean
  /** Nothing if it is what there already is in the editor. */
  onRecover?: () => void
  onUndo: (changes: ChangedHelp[]) => void
}

function One({ version: found, before, published, isInUse, isInDraft, onRecover, onUndo }: OneProps) {
  const { slug, isDelivered } = useManagedForm()
  const { version, publishedAt, by, note, isOnlyHelp, form } = found
  const id = `version-${version}`
  const ofHelp = before && isOnlyHelp ? helpChangesOf(before, form) : []
  const places = ofHelp.map(({ place }) => place)
  const isStill =
    published && areHelp(published, places) && places.every((place) => saysTheSame(published, form, place))
  const changes = before && ofHelp.length === 0 ? changesOf(before, form, 0) : []
  const which = <span className="visually-hidden"> {text.of(version)}</span>
  return (
    <section className="block block--short version" aria-labelledby={id}>
      <div className="block__bar">
        <h3 className="block__title" id={id}>
          {text.name(version)}
        </h3>
        {(isInUse || isInDraft) && (
          <span className="version__mark">{isInUse ? text.inUse : text.inDraft}</span>
        )}
        <p className="version__when">
          <time dateTime={publishedAt}>{shortDate(new Date(publishedAt))}</time>
          {by && ` · ${by.isYou ? messages.publish.changes.you : by.name}`}
        </p>
        <div className="version__do">
          {ofHelp.length > 0 && isStill && (
            <button type="button" className="link-button" onClick={() => onUndo(ofHelp)}>
              {text.undo}
              <span className="visually-hidden"> {text.ofOne(version)}</span>
            </button>
          )}
          {onRecover && (
            <button type="button" className="link-button" onClick={onRecover}>
              {text.recover}
              {which}
            </button>
          )}
          {!isDelivered && (
            <Link className="link-button" to={`/manage/${slug}/versions/${version}`}>
              {text.see}
              {which}
            </Link>
          )}
        </div>
      </div>
      {note && <p className="version__note">{note}</p>}
      {!before ? (
        <p className="publish__note">{text.first(questionsOf(form.pages).length)}</p>
      ) : ofHelp.length > 0 ? (
        <>
          <HelpDifferences form={form} changes={ofHelp} />
          {!isStill && <p className="publish__note">{text.isOld}</p>}
        </>
      ) : changes.length > 0 ? (
        <ChangeList changes={changes} />
      ) : (
        <p className="publish__note">{text.small}</p>
      )}
    </section>
  )
}

/** As who answered it saw it, with the settings that it has now. */
export function VersionPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { version, publishedAt } = useLoaderData<PublishedDraft>()
  return (
    <main className="preview">
      <title>{`${text.name(version)} · ${title} · ${institution}`}</title>
      <div className="preview__version">
        <Link className="back" to={`/manage/${slug}/versions`}>
          <Icon name="back" />
          {text.title}
        </Link>
        <h2 className="toolbar__title">{text.name(version)}</h2>
        <p>{text.publishedOn(longDate(new Date(publishedAt)))}</p>
      </div>
      <PreviewFrame address={versionTrialAddress(slug, version)} title={text.name(version)} />
    </main>
  )
}
