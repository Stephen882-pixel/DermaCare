import { Fragment, useEffect, useRef } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { ChatCards } from './chat-cards.tsx'
import { ChatForm } from './chat-form.tsx'
import { ChatText } from './chat-text.tsx'
import { ChatWelcome } from './chat-welcome.tsx'
import { useChat } from './use-chat.ts'
import './assistant-panel.css'

export function AssistantPanel() {
  const { messages, isLoading, exchange, error, send, stop, startAgain } = useChat()
  const end = useRef<HTMLDivElement>(null)
  const isEmpty = messages.length === 0 && !exchange

  useEffect(() => {
    const list = end.current?.parentElement
    list?.scrollTo?.({ top: list.scrollHeight })
  }, [messages.length, exchange])

  return (
    <aside className="assistant" aria-label="Assistant">
      <header>
        <Icon name="sparkle" />
        <h2>Assistant</h2>
        {!isEmpty && <Button onClick={startAgain}>New chat</Button>}
      </header>

      <div className="chat" role="log" aria-busy={exchange !== null}>
        {isEmpty && !isLoading && <ChatWelcome onAsk={send} />}
        {messages.map(({ id, role, text, a2ui }) => (
          <Fragment key={id}>
            {text && (
              <p className={`chat-${role}`}>
                {role === 'assistant' ? <ChatText text={text} /> : text}
              </p>
            )}
            {a2ui && <ChatCards messages={a2ui} />}
          </Fragment>
        ))}
        {exchange && (
          <>
            <p className="chat-user">{exchange.question}</p>
            {exchange.answer && (
              <p className="chat-assistant">
                <ChatText text={exchange.answer} />
              </p>
            )}
            <ChatCards messages={exchange.a2ui} />
            {exchange.working && <p className="chat-working">{exchange.working}…</p>}
          </>
        )}
        <ErrorMessage error={error} />
        <div ref={end} />
      </div>

      <ChatForm isAnswering={exchange !== null} onSend={send} onStop={stop} />
    </aside>
  )
}
