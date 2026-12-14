import { formatTime } from '@dermacare/shared'
import { useSession } from '../../shared/session.ts'
import { useNow } from '../../shared/use-now.ts'

function findGreeting(now: Date) {
  const time = formatTime(now)
  if (time < '12:00') return 'Good morning'
  return time < '17:00' ? 'Good afternoon' : 'Good evening'
}

export function ClinicGreeting() {
  const greeting = findGreeting(useNow())
  const firstName = useSession()?.user.name.split(' ')[0]
  return `${greeting}, ${firstName}.`
}
