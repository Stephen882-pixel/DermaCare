import type { AgentToRendererMessage } from '@dermacare/catalog'
import { Component, lazy, Suspense, type ReactNode } from 'react'

const A2uiSurfaces = lazy(() => import('./a2ui-surfaces.tsx'))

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

export function ChatCards({ messages }: { messages: AgentToRendererMessage[] }) {
  if (messages.length === 0) return null

  return (
    <CardErrorBoundary>
      <Suspense fallback={<p className="chat-working">Loading the card…</p>}>
        <A2uiSurfaces messages={messages} />
      </Suspense>
    </CardErrorBoundary>
  )
}
