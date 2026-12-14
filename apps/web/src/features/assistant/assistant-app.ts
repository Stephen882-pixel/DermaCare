import type { ComponentType } from 'react'
import type { SurfacesProps } from './a2ui-surfaces.tsx'

// Everything the chat has to know about the app it is shown in.
export type AssistantApp = {
  introduction: string
  suggestions: string[]
  hint: string
  placeholder: string
  // A link in an answer is a path followed by a number, such as /plans/12.
  links: { path: string; label: string }[]
  // What is loaded again after every answer.
  queriesToRefresh: string[]
  Cards: ComponentType<SurfacesProps>
}
