import { formatTime } from '@dermacare/shared'
import { useNow } from '../../shared/use-now.ts'
import { useSession } from '../../shared/session.ts'
import type { AssistantApp } from './assistant-app.ts'

function findGreeting(now: Date) {
  const time = formatTime(now)
  if (time < '12:00') return 'Good morning'
  return time < '17:00' ? 'Good afternoon' : 'Good evening'
}

type ChatWelcomeProps = Pick<AssistantApp, 'introduction' | 'suggestions'> & {
  onAsk: (question: string) => void
}

export function ChatWelcome({ introduction, suggestions, onAsk }: ChatWelcomeProps) {
  const now = useNow()
  const firstName = useSession()?.user.name.split(' ')[0]

  return (
    <div className="chat-welcome">
      <p className="chat-greeting">
        {findGreeting(now)}, {firstName}.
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
