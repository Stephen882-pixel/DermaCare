import { formatTime } from '@dermacare/shared'
import { useNow } from '../../shared/use-now.ts'
import { useSession } from '../../shared/session.ts'

const suggestions = [
  'Dr. Otieno is sick tomorrow, sort out his patients',
  'Book six laser sessions for Wanjiru Njoroge, on Saturdays at 10',
  'Can Daniel Maina go home?',
  'Who still has to pay?',
  'How was last week?',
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
      <p>
        I can look things up, book and cancel, check patients in, and prepare a plan for a course or
        when someone is away.
      </p>
      <h3>Try asking</h3>
      {suggestions.map((question) => (
        <button key={question} type="button" onClick={() => onAsk(question)}>
          {question}
        </button>
      ))}
    </div>
  )
}
