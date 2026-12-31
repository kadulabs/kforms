import { useReadingIn } from '../words/reading-in.tsx'
import { LongText } from './rich-text.tsx'

interface Props {
  message: string
  messageIn?: Record<string, string> | undefined
  className: string
}

/** What the owner of the form says apart from it. If it is not in the language in which somebody reads, as it was written. */
export function OwnerMessage({ message, messageIn = {}, className }: Props) {
  const { language, original } = useReadingIn()
  const said = messageIn[language]
  return <LongText className={className} text={said ?? message} {...(!said && { lang: original })} />
}
