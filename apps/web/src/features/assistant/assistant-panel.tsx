import type { ChatMessageDto } from '@dermacare/shared'
import { useRef } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import type { AssistantApp } from './assistant-app.ts'
import { ChatForm } from './chat-form.tsx'
import { ChatMessage } from './chat-message.tsx'
import { ChatWelcome } from './chat-welcome.tsx'
import { findCardState, useChat } from './use-chat.ts'
import { useNewestInView } from './use-newest-in-view.ts'
import './assistant-panel.css'

function groupIntoTurns(messages: ChatMessageDto[]) {
  const turns: ChatMessageDto[][] = []
  for (const message of messages) {
    if (message.role === 'user' || turns.length === 0) turns.push([])
    turns.at(-1)!.push(message)
  }
  return turns
}

export function AssistantPanel({ app }: { app: AssistantApp }) {
  const { messages, isLoading, exchange, error, openCardRef, send, act, stop, startAgain } =
    useChat(app)
  const chat = useRef<HTMLDivElement>(null)
  const isEmpty = messages.length === 0 && !exchange
  const turns = groupIntoTurns(messages)

  useNewestInView(chat, exchange?.question ?? messages.at(-1)?.id)

  return (
    <aside className="assistant" aria-label="Assistant">
      <header>
        <Icon name="sparkle" />
        <h2>Assistant</h2>
        {!isEmpty && <Button onClick={startAgain}>New chat</Button>}
      </header>

      <div ref={chat} className="chat" role="log" aria-busy={exchange !== null}>
        {isEmpty && !isLoading && <ChatWelcome {...app} onAsk={send} />}
        {turns.map((turn, index) => (
          <div key={turn[0].id} className="chat-turn">
            {turn.map((message) => (
              <ChatMessage
                key={message.id}
                app={app}
                {...message}
                state={findCardState(message, exchange)}
                onAction={act}
                openCardRef={openCardRef}
              />
            ))}
            {!exchange && index === turns.length - 1 && <ErrorMessage error={error} />}
          </div>
        ))}
        {exchange && (
          <div className="chat-turn">
            <p className="chat-user">{exchange.question}</p>
            <ChatMessage
              app={app}
              role="assistant"
              text={exchange.answer}
              a2ui={exchange.a2ui}
              state="waiting"
              onAction={act}
              openCardRef={openCardRef}
            />
            {exchange.working && <p className="chat-working">{exchange.working}…</p>}
          </div>
        )}
        {(exchange || turns.length === 0) && <ErrorMessage error={error} />}
      </div>

      <ChatForm {...app} isAnswering={exchange !== null} onSend={send} onStop={stop} />
    </aside>
  )
}
