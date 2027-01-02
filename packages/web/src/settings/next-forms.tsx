import { mostNextForms, type NextFormList } from '@kaduforms/api'
import { stateName } from '@kaduforms/core'
import { useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { chooseNextForm, getNextFormAgain, stopNextForm } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { type Notice, NoticeLine } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import type { OpenedSettings } from '../routes.tsx'

const text = messages.nextForms

type Next = NextFormList['next'][number]

/** The forms that are offered to who has sent this one. */
export function NextForms() {
  const { slug } = useManagedForm()
  const { next } = useLoaderData<OpenedSettings>()
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useState<Notice>()
  const orFail = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch {
      setNotice({ text: messages.settings.failed, isProblem: true })
    }
  }
  const remove = ({ slug: gone, title }: Next) =>
    orFail(async () => {
      const { choice } = await getNextFormAgain(slug, gone)
      await stopNextForm(slug, gone)
      await revalidate()
      const undo = () =>
        orFail(async () => {
          await chooseNextForm(slug, gone, choice!)
          await revalidate()
          setNotice(undefined)
        })
      setNotice({ text: text.removed(nameOf(title)), ...(choice && { undo }) })
    })
  return (
    <section className="block" aria-labelledby="next">
      <h3 className="block__title" id="next">
        {text.title}
      </h3>
      <div className="props">
        <p>{text.detail}</p>
        <NoticeLine notice={notice} />
        {next.length > 0 && (
          <ul className="after">
            {next.map((each) => (
              <li key={each.slug}>
                <div className="after__what">
                  <h4>{nameOf(each.title)}</h4>
                  <p>
                    {whenOf(each)} {text.brought(each.brought)}
                  </p>
                  {each.state !== 'open' && (
                    <p className="after__state">
                      <FormState state={each.state} /> {text.notNow}
                    </p>
                  )}
                </div>
                <div className="after__do">
                  <Link className="link-button" to={`/manage/${slug}/settings/next/${each.slug}`}>
                    {text.change}
                    <span className="visually-hidden">{text.which(nameOf(each.title))}</span>
                  </Link>
                  <button type="button" className="link-button" onClick={() => void remove(each)}>
                    {text.remove}
                    <span className="visually-hidden">{text.which(nameOf(each.title))}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {next.length < mostNextForms ? (
          <Link className="button after__add" to={`/manage/${slug}/settings/next`}>
            <Icon name="plus" />
            {text.add}
          </Link>
        ) : (
          <p className="prop__help">{text.noMore(mostNextForms)}</p>
        )}
      </div>
    </section>
  )
}

const nameOf = (title: string) => title.trim() || messages.myForms.untitled

const whenOf = ({ states }: Next) =>
  !states
    ? text.atOnce
    : states.length > 0
      ? text.inState(states.map((state) => stateName(state)))
      : text.neverNow
