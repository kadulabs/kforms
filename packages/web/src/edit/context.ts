import { createContext, use } from 'react'
import type { Editor } from './use-editing.ts'

/** The form that is being changed, for all the parts of the editor. */
export const EditorContext = createContext<Editor | undefined>(undefined)

export function useEditor(): Editor {
  const editor = use(EditorContext)
  if (!editor) throw new Error('This is only used inside the editor.')
  return editor
}
