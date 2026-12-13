import type { AppointmentDto } from '@dermacare/shared'
import { NumberCard } from '../../shared/ui/number-card.tsx'
import type { WaitingPatient } from './waiting.ts'

type DayNumbersProps = { appointments: AppointmentDto[]; waiting: WaitingPatient[] | null }

export function DayNumbers({ appointments, waiting }: DayNumbersProps) {
  const booked = appointments.filter(({ status }) => status !== 'cancelled').length
  const missed = appointments.filter(({ status }) => status === 'missed').length
  const waitingNumbers = waiting
    ? [
        { label: 'waiting now', value: waiting.length },
        { label: 'longest wait', value: waiting[0] ? `${waiting[0].minutes} min` : '–' },
      ]
    : []

  return (
    <NumberCard
      numbers={[
        { label: 'booked', value: booked },
        ...waitingNumbers,
        { label: 'did not arrive', value: missed },
      ]}
    />
  )
}
