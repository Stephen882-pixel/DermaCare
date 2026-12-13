import { clinicDay } from '@dermacare/shared'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useNow } from '../../shared/use-now.ts'
import { useAppointmentsOn } from '../appointments/queries.ts'
import { WaitingRoom } from './waiting-room.tsx'
import { listWaiting } from './waiting.ts'

export function WaitingRoomNow() {
  const now = useNow()
  const appointments = useAppointmentsOn(clinicDay(now).date)
  if (appointments.error) return <ErrorMessage error={appointments.error} />
  if (!appointments.data) return <p>Loading the waiting room…</p>

  return <WaitingRoom waiting={listWaiting(appointments.data, now)} heading="h3" />
}
