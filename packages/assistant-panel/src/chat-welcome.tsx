import type { AssistantApp } from './assistant-app.ts'

type ChatWelcomeProps = Pick<AssistantApp, 'Greeting' | 'introduction' | 'suggestions'> & {
  onAsk: (question: string) => void
}

export function ChatWelcome({ Greeting, introduction, suggestions, onAsk }: ChatWelcomeProps) {
  return (
    <div className="chat-welcome">
      <p className="chat-greeting">
        <Greeting />
      </p>
      <p>{introduction}</p>
      <h3>Try asking</h3>
      {suggestions.map((question) => (
        <button key={question} type="button" onClick={() => onAsk(question)}>
          {question}
        </button>
      ))}
    </div>
  )
}
