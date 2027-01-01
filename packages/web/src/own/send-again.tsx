import type { AnsweredForm } from '@kaduforms/api'
import type { Answers } from '@kaduforms/core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { beginWith, hasBegunAnother } from '../fill/prefilled.ts'
import { Asking } from '../pages/asking.tsx'
import { useWords } from '../words/reading-in.tsx'

interface Props {
  again: NonNullable<AnsweredForm['again']>
  /** The ones of this one. */
  answers: Answers
}

/** To send another one that begins with the same answers. */
export function SendAgain({ again, answers }: Props) {
  const { again: text } = useWords().own
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const begin = async () => {
    beginWith(answers, again)
    await navigate(`/${again.slug}`)
  }
  return (
    <>
      <button
        type="button"
        className="button"
        onClick={() => (hasBegunAnother(again) ? setIsAsking(true) : void begin())}
      >
        {text.action}
      </button>
      {isAsking && (
        <Asking
          text={text}
          title={text.ask}
          detail={text.detail}
          action={text.replace}
          onConfirm={begin}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
