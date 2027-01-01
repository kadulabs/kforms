import { useState } from 'react'
import { useRevalidator } from 'react-router'
import { sendNotices } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import type { Notice } from './notice-line.tsx'

const text = messages.deliveries.untold

/** To tell by email all the people that have something and nobody has told. */
export function TellUntold({ total, say }: { total: number; say: (notice: Notice) => void }) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [isAsking, setIsAsking] = useState(false)
  const [news, setNews] = useState<string>()
  const tell = async () => {
    if ((await sendNotices(slug, 'untold')) === 'too_many') return setNews(text.tooMany)
    setIsAsking(false)
    await revalidate()
    say({ text: text.sent })
  }
  return (
    <>
      <button
        type="button"
        className="button"
        aria-haspopup="dialog"
        onClick={() => {
          setNews(undefined)
          setIsAsking(true)
        }}
      >
        <Icon name="email" />
        {text.action(total)}
      </button>
      {isAsking && (
        <Confirm
          title={text.ask(total)}
          detail={text.detail}
          action={text.action(total)}
          startsAtCancel
          news={news}
          onConfirm={tell}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
