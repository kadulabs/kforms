import type { Form, ImageContents } from '@kforms/core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { createForm } from '../api.ts'
import { messages } from '../messages.ts'
import { sendImages } from '../publish/definition-file.ts'

/** What is created, or what does not let it. */
export type Start = { form: Form; images?: ImageContents } | { problem: string }

/** To create a form and open it in the editor. What does not let it is said in the field that `refuse` has. */
export function useCreation(refuse: (problem: string) => void) {
  const navigate = useNavigate()
  const [isCreating, setIsCreating] = useState(false)
  const create = async (read: () => Start | Promise<Start>) => {
    if (isCreating) return
    setIsCreating(true)
    try {
      const start = await read()
      const problem = 'problem' in start ? start.problem : start.images && (await sendImages(start.images))
      if (problem || 'problem' in start) refuse(problem!)
      else {
        const { slug } = await createForm(start.form)
        // To go back does not come here, where it would be created again.
        return await navigate(`/manage/${slug}/edit`, { replace: true })
      }
    } catch {
      refuse(messages.newForm.failed)
    }
    setIsCreating(false)
  }
  return { isCreating, create }
}
