import { formatDateWithYear, formatTime, type AppointmentDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import { statusLabels } from './status-labels.ts'
import './booking-table.css'

type BookingTableProps = {
  title: string
  emptyText: string
  appointments: AppointmentDto[]
  onSelect: (appointment: AppointmentDto) => void
}

export function BookingTable({ title, emptyText, appointments, onSelect }: BookingTableProps) {
  return (
    <Card className="table-card booking-table" aria-label={title}>
      <h2>{title}</h2>
      {appointments.length === 0 ? (
        <p>{emptyText}</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Reason</th>
                <th scope="col">With</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => {
                const startsAt = new Date(appointment.startsAt)
                return (
                  <tr key={appointment.id}>
                    <th scope="row">
                      <button type="button" onClick={() => onSelect(appointment)}>
                        {formatDateWithYear(startsAt)}, {formatTime(startsAt)}
                      </button>
                    </th>
                    <td>{appointment.service.name}</td>
                    <td>
                      <PractitionerTag {...appointment.practitioner} />
                    </td>
                    <td>{statusLabels[appointment.status]}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
