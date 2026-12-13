import type { ChatMessageDto } from '@dermacare/shared'
import { ChatCards } from './chat-cards.tsx'
import { ChatText } from './chat-text.tsx'
import type { SurfacesProps } from './a2ui-surfaces.tsx'

type ChatMessageProps = Pick<ChatMessageDto, 'role' | 'text' | 'a2ui'> &
  Pick<SurfacesProps, 'onAction'>

export function ChatMessage({ role, text, a2ui, onAction }: ChatMessageProps) {
  return (
    <>
      {text && (
        <p className={`chat-${role}`}>{role === 'assistant' ? <ChatText text={text} /> : text}</p>
      )}
      <ChatCards messages={a2ui} onAction={onAction} />
    </>
  )
}
