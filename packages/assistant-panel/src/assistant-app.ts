import type { ComponentType, ReactNode } from 'react'
import type { SurfacesProps } from './a2ui-surfaces.tsx'

type RequestOptions = { method?: 'GET' | 'POST'; body?: object; signal?: AbortSignal }

// Everything the chat has to know about the app it is shown in.
export type AssistantApp = {
  // Calls the API of the app with the login of the user. Throws an Error when that fails.
  request: (path: string, options?: RequestOptions) => Promise<Response>
  Greeting: ComponentType
  introduction: string
  suggestions: string[]
  hint: string
  placeholder: string
  // A link in an answer is a path followed by a number, such as /plans/12.
  links: { path: string; label: string }[]
  Link: ComponentType<{ to: string; className: string; children: ReactNode }>
  // What is loaded again after every answer.
  queriesToRefresh: string[]
  Cards: ComponentType<SurfacesProps>
}
