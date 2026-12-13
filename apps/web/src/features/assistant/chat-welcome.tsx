import { formatTime } from '@dermacare/shared'
import { useNow } from '../../shared/use-now.ts'
import { useSession } from '../../shared/session.ts'

const suggestions = [
  'What can you help me with?',
  'Where do I say that a doctor is sick?',
  'Where do I see who still has to pay?',
]

function findGreeting(now: Date) {
  const time = formatTime(now)
  if (time < '12:00') return 'Good morning'
  return time < '17:00' ? 'Good afternoon' : 'Good evening'
}

export function ChatWelcome({ onAsk }: { onAsk: (question: string) => void }) {
  const now = useNow()
  const firstName = useSession()?.user.name.split(' ')[0]

  return (
    <div className="chat-welcome">
      <p className="chat-greeting">
        {findGreeting(now)}, {firstName}.
      </p>
      <p>I can explain where to find things. Soon I can also look things up and prepare plans.</p>
      <h3>Try asking</h3>
      {suggestions.map((question) => (
        <button key={question} type="button" onClick={() => onAsk(question)}>
          {question}
        </button>
      ))}
    </div>
  )
}
