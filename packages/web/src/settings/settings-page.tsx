import type { ManagedForm } from '@kaduforms/api'
import { Link, useLoaderData } from 'react-router'
import { allow, stopAllowing } from '../api.ts'
import { CheckProperty, OptionText, SelectProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import type { OpenedSettings } from '../routes.tsx'
import { Allowlist } from './allowlist.tsx'
import { ByEmail } from './by-email.tsx'
import { Doubts } from './doubts.tsx'
import { Finish } from './finish.tsx'
import { Group, useSettings } from './group.tsx'
import { NextForms } from './next-forms.tsx'
import { Quiz } from './quiz.tsx'
import { Removal } from './removal.tsx'
import { Request } from './request.tsx'
import { When } from './when.tsx'

const text = messages.settings

/** What is decided of a form apart from what it says. It is so as soon as it is chosen. */
export function SettingsPage() {
  const institution = useInstitution()
  const { title, isQuiz, isRequest, isDelivered } = useManagedForm()
  const [notice, setNotice] = useNotice()
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <div className="settings__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        <p className="page__text">{text.detail}</p>
      </div>
      <NoticeLine notice={notice} />
      <div className="settings">
        <div className="settings__side">
          <Who />
          {isQuiz && <Quiz />}
          {isRequest && <Request />}
          {isRequest && !isDelivered && <ByEmail />}
          {!isDelivered && <InHomePage />}
          {!isDelivered && <Doubts />}
        </div>
        <div className="settings__side">
          {!isDelivered && <When />}
          {!isDelivered && <Finish />}
          <NextForms />
        </div>
        <Removal onDone={setNotice} />
      </div>
    </main>
  )
}

function Who() {
  const form = useManagedForm()
  const { isDelivered, needsAccount, isLimited, isAnonymous, isOnce, allowsChanges, submissions } = form
  const { status, set } = useSettings()
  const { who } = text
  const kinds = [
    { ...who.anyone, settings: { isDelivered: false, needsAccount: false } },
    { ...who.account, settings: { isDelivered: false, needsAccount: true, isLimited: false } },
    { ...who.list, settings: { isDelivered: false, needsAccount: true, isLimited: true } },
    { ...who.nobody, settings: { isDelivered: true } },
  ]
  const chosen = isDelivered ? 3 : !needsAccount ? 0 : isLimited ? 2 : 1
  return (
    <Group id="who" title={who.title} status={status} after={chosen === 2 && <WhoCanAnswer />}>
      <div className="options" role="radiogroup" aria-labelledby="who">
        {kinds.map(({ name, detail, settings }, index) => (
          <label key={name} className="option">
            <input
              className="option__mark"
              type="radio"
              name="who"
              checked={index === chosen}
              onChange={() => void set(settings)}
            />
            <OptionText name={name} description={detail} />
          </label>
        ))}
      </div>
      {isDelivered && <ByUnit />}
      {needsAccount && !isDelivered && (
        <div className="props__own">
          <div className="options">
            <CheckProperty
              label={who.once}
              {...(isAnonymous && { help: who.onceAnonymous })}
              isChecked={isOnce}
              onChange={(isChecked) => void set({ isOnce: isChecked })}
            />
            <CheckProperty
              label={who.anonymous}
              help={isAnonymous && submissions > 0 ? who.anonymousLater : who.anonymousDetail}
              isChecked={isAnonymous}
              onChange={(isChecked) => void set({ isAnonymous: isChecked })}
            />
            <CheckProperty
              label={who.changes}
              help={
                form.isQuiz && form.told !== 'nothing'
                  ? who.changesUntilScore
                  : form.isRequest
                    ? who.changesUntilReview
                    : who.changesDetail
              }
              whyNot={whyNoChanges(form)}
              isChecked={allowsChanges}
              onChange={(isChecked) => void set({ allowsChanges: isChecked })}
            />
          </div>
        </div>
      )}
    </Group>
  )
}

function WhoCanAnswer() {
  const { slug } = useManagedForm()
  const { allowlist } = useLoaderData<OpenedSettings>()
  return (
    <Allowlist
      list={allowlist}
      empty={text.allowlist.empty}
      onAdd={(added) => allow(slug, added)}
      onRemove={(id) => stopAllowing(slug, id)}
    />
  )
}

/** Nobody answers it: where it is filled in. */
function ByUnit() {
  const { slug, state } = useManagedForm()
  const { byUnit } = text.who
  if (state !== 'draft' && state !== 'delivered') return null
  return (
    <div className="props__own settings__unit">
      <p>{byUnit[state]}</p>
      {state === 'delivered' && (
        <Link className="button" to={`/manage/${slug}/deliver`}>
          <Icon name="sheet" />
          {messages.deliveries.add}
        </Link>
      )}
    </div>
  )
}

function whyNoChanges({ isAnonymous, timeLimit, isQuiz, told, isToldLater }: ManagedForm) {
  const { who } = text
  if (isAnonymous) return who.noChanges
  if (timeLimit) return who.noChangesInTime
  return isQuiz && told !== 'nothing' && !isToldLater ? who.noChangesWithScore : undefined
}

function InHomePage() {
  const { isListed, section, needsAccount, isLimited } = useManagedForm()
  const { sections } = useLoaderData<OpenedSettings>()
  const { status, set } = useSettings()
  return (
    <Group id="home" title={text.home.title} status={status}>
      <CheckProperty
        label={text.home.show}
        help={needsAccount && isLimited ? text.home.limited : text.home.detail}
        isChecked={isListed}
        onChange={(isChecked) => void set({ isListed: isChecked })}
      />
      {isListed && sections.length > 0 && (
        <div className="props__own">
          <SelectProperty
            id="section"
            label={text.home.section}
            help={text.home.sectionHelp}
            value={section ?? ''}
            onChange={(id) => void set({ section: id || null })}
          >
            <option value="">{text.home.noSection}</option>
            {sections.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectProperty>
        </div>
      )}
    </Group>
  )
}
