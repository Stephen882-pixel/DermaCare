import { Component, Suspense, type ReactNode } from 'react'
import type { SurfacesProps } from './a2ui-surfaces.tsx'
import type { AssistantApp } from './assistant-app.ts'

class CardErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) return <p role="alert">This card could not be shown.</p>
    return this.props.children
  }
}

type ChatCardsProps = SurfacesProps & Pick<AssistantApp, 'Cards'>

export function ChatCards({ Cards, ...props }: ChatCardsProps) {
  if (props.messages.length === 0) return null

  return (
    <CardErrorBoundary>
      <Suspense fallback={<p className="chat-working">Loading the card…</p>}>
        <Cards {...props} />
      </Suspense>
    </CardErrorBoundary>
  )
}
