import type { AppointmentDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import type { WaitingPatient } from './waiting.ts'
import './day-numbers.css'

type DayNumbersProps = { appointments: AppointmentDto[]; waiting: WaitingPatient[] | null }

export function DayNumbers({ appointments, waiting }: DayNumbersProps) {
  const booked = appointments.filter(({ status }) => status !== 'cancelled').length
  const missed = appointments.filter(({ status }) => status === 'missed').length

  return (
    <Card className="day-numbers">
      <dl>
        <DayNumber label="booked" value={booked} />
        {waiting && <DayNumber label="waiting now" value={waiting.length} />}
        {waiting && (
          <DayNumber label="longest wait" value={waiting[0] ? `${waiting[0].minutes} min` : '–'} />
        )}
        <DayNumber label="did not arrive" value={missed} />
      </dl>
    </Card>
  )
}

function DayNumber({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
