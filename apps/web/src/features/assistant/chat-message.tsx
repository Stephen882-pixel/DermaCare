import type { ChatMessageDto } from '@dermacare/shared'
import { ChatCards } from './chat-cards.tsx'
import { ChatText } from './chat-text.tsx'
import type { SurfacesProps } from './a2ui-surfaces.tsx'
import type { AssistantApp } from './assistant-app.ts'

type ChatMessageProps = Pick<ChatMessageDto, 'role' | 'text' | 'a2ui'> &
  Pick<SurfacesProps, 'state' | 'onAction' | 'openCardRef'> & { app: AssistantApp }

export function ChatMessage({ app, role, text, a2ui, ...card }: ChatMessageProps) {
  return (
    <>
      {text && (
        <p className={`chat-${role}`}>
          {role === 'assistant' ? <ChatText text={text} links={app.links} /> : text}
        </p>
      )}
      <ChatCards Cards={app.Cards} messages={a2ui} {...card} />
    </>
  )
}
