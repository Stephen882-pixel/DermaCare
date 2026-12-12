import { clinicDay, formatShortDate, type AppointmentDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import { statusLabels } from '../appointments/status-labels.ts'
import './course-card.css'

export function CourseCard({ sessions }: { sessions: AppointmentDto[] }) {
  const { practitioner, service } = sessions[0]

  return (
    <Card>
      <header className="course-header">
        <h2>{service.name} course</h2>
        <p>
          {sessions.length} sessions with {practitioner.name}
        </p>
      </header>
      <ol className="course-sessions" data-practitioner={practitioner.id}>
        {sessions.map(({ id, startsAt, status }, index) => (
          <li key={id} data-status={status}>
            <strong>{formatShortDate(clinicDay(new Date(startsAt)).date)}</strong>
            <span>
              Session {index + 1} · {statusLabels[status]}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
