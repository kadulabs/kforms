import type { NextForm } from '@kaduforms/api'
import { languagesOf } from '@kaduforms/core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Asking } from '../pages/asking.tsx'
import { useReadingIn, useTranslated, useWords } from '../words/reading-in.tsx'
import { useIsInside } from './inside.tsx'
import { type Before, beginNext, hasBegunAnother, isOnAfter } from './prefilled.ts'

interface Props {
  next: NextForm[]
  /** What has been sent, and how it is called for who reads it. */
  before: Omit<Before, 'after'>
}

/** The forms that go after one that has been sent, and already have some of its answers. */
export function NextForms({ next, before }: Props) {
  const { next: text } = useWords()
  // There it would open inside the page of another web, and it may not be one of its forms.
  if (useIsInside()) return null
  return (
    <section className="block block--fit next-forms" aria-labelledby="next-forms">
      <h2 className="block__title" id="next-forms">
        {text.title}
      </h2>
      <ul className="next-forms__list">
        {next.map((form) => (
          <li key={form.slug}>
            <Offered form={form} before={before} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Offered({ form, before }: Omit<Props, 'next'> & { form: NextForm }) {
  const { next: text } = useWords()
  const { language } = useReadingIn()
  const navigate = useNavigate()
  const { title, summary } = useTranslated(form)
  const [isAsking, setIsAsking] = useState(false)
  const [isOn] = useState(() => isOnAfter(form))
  const titleIn = languagesOf(form).includes(language) ? undefined : form.language
  const brought = Object.keys(form.answers).length
  const open = async () => navigate(`/${form.slug}`)
  const begin = async () => {
    beginNext(form, before)
    await open()
  }
  const press = () => {
    if (isOn) void open()
    else if (hasBegunAnother(form)) setIsAsking(true)
    else void begin()
  }
  return (
    <>
      <div className="next-forms__what">
        <h3 lang={titleIn}>{title}</h3>
        {summary?.trim() && <p lang={titleIn}>{summary}</p>}
        {brought > 0 && !isOn && <p className="next-forms__brings">{text.brings(brought)}</p>}
      </div>
      <button
        type="button"
        className="button button--primary"
        aria-label={`${isOn ? text.goOn : text.begin}: ${title}`}
        onClick={press}
      >
        {isOn ? text.goOn : text.begin}
      </button>
      {isAsking && (
        <Asking
          text={text}
          title={text.ask(title)}
          detail={text.detail}
          action={text.replace}
          onConfirm={begin}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
