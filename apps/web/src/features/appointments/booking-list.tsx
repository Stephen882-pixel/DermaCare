import { formatDateWithYear, formatTime, type AppointmentDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import { statusLabels } from './status-labels.ts'
import '../../shared/ui/line-list.css'

const maxShown = 3

type BookingListProps = { title: string; emptyText: string; appointments: AppointmentDto[] }

export function BookingList({ title, emptyText, appointments }: BookingListProps) {
  const hidden = appointments.length - maxShown

  return (
    <Card aria-label={title}>
      <h4>{title}</h4>
      {appointments.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <ul className="line-list">
          {appointments
            .slice(0, maxShown)
            .map(({ id, service, practitioner, startsAt, status }) => (
              <li key={id}>
                <div>
                  <strong>{service.name}</strong>
                  <span>{practitioner.name}</span>
                </div>
                <div>
                  {formatDateWithYear(new Date(startsAt))}, {formatTime(new Date(startsAt))}
                  <span>{statusLabels[status]}</span>
                </div>
              </li>
            ))}
          {hidden > 0 && <li>And {hidden} more</li>}
        </ul>
      )}
    </Card>
  )
}
