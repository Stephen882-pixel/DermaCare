import type { ChatMessageDto } from '@dermacare/shared'
import { ChatCards } from './chat-cards.tsx'
import { ChatText } from './chat-text.tsx'

export function ChatMessage({ role, text, a2ui }: Pick<ChatMessageDto, 'role' | 'text' | 'a2ui'>) {
  return (
    <>
      {text && (
        <p className={`chat-${role}`}>{role === 'assistant' ? <ChatText text={text} /> : text}</p>
      )}
      <ChatCards messages={a2ui} />
    </>
  )
}
