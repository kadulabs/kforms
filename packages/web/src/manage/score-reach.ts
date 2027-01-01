import type { ManagedForm } from '@kaduforms/api'
import { messages } from '../messages.ts'
import { knowsWho } from './knows-who.ts'

const { when: text } = messages.settings.quiz

type Settings = Pick<ManagedForm, 'isDelivered' | 'needsAccount' | 'isAnonymous' | 'notified' | 'isToldLater'>

/**
 * How a score that is published is read, if it is not known who has answered: with the link that arrives where it writes its
 * email, or in no way. Nothing if it is known.
 */
export function readsWithoutName(
  form: Settings,
  emailQuestion: string | undefined,
): { canRead: boolean; says: string } | undefined {
  if (knowsWho(form)) return undefined
  const { needsAccount, notified, isToldLater } = form
  const sendsEmail = notified !== undefined
  if (sendsEmail && emailQuestion)
    return { canRead: true, says: text.link(needsAccount, emailQuestion.trim()) }
  const says = needsAccount ? text.anonymous(isToldLater) : text.noAccount(sendsEmail, isToldLater)
  return { canRead: false, says }
}
