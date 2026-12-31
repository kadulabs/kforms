import type { Form, ImageContents } from '@kaduforms/core'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { createForm } from '../api.ts'
import { messages } from '../messages.ts'
import { sendImages } from '../publish/definition-file.ts'
import { readFormsView, writeFormsView } from './my-forms-view.ts'

/** What is created, or what does not let it. */
export type Start = { form: Form; images?: ImageContents } | { problem: string }

/** The collection that was open, where the form is created. It is in the address of all the pages that there are until then. */
export function useOpenCollection() {
  const { collection } = readFormsView(useSearchParams()[0])
  return { collection, query: writeFormsView({ ...(collection && { collection }) }) }
}

/** To create a form and open it in the editor. What does not let it is said in the field that `refuse` has. */
export function useCreation(refuse: (problem: string) => void) {
  const navigate = useNavigate()
  const { collection } = useOpenCollection()
  const [isCreating, setIsCreating] = useState(false)
  const create = async (read: () => Start | Promise<Start>) => {
    if (isCreating) return
    setIsCreating(true)
    try {
      const start = await read()
      const problem = 'problem' in start ? start.problem : start.images && (await sendImages(start.images))
      if (problem || 'problem' in start) refuse(problem!)
      else {
        const { slug } = await createForm(start.form, collection)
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
