import { findShift, formatTime, type AppointmentDto, type PractitionerDto } from '@dermacare/shared'
import { useNow } from '../../shared/use-now.ts'
import { absenceLabels } from '../plans/absence-reasons.ts'
import { statusLabels } from '../appointments/status-labels.ts'
import { findRange, listRows, place, type CalendarRange } from './calendar-layout.ts'
import './calendar.css'

type CalendarProps = {
  date: string
  practitioners: PractitionerDto[]
  appointments: AppointmentDto[]
  onSelect: (appointment: AppointmentDto) => void
}

export function Calendar({ date, practitioners, appointments, onSelect }: CalendarProps) {
  const now = useNow()
  const visible = appointments.filter(({ status }) => status !== 'cancelled')
  const range = findRange(date, practitioners, visible)

  if (!range) return <p>The clinic is closed on this day.</p>

  const isNowVisible = range.startsAt <= now && now < range.endsAt

  return (
    <div className="calendar" role="region" aria-label="Calendar" tabIndex={0}>
      <div className="calendar-grid">
        <div className="calendar-times" aria-hidden="true">
          {listRows(range).map((time) => (
            <span key={time.toISOString()}>{formatTime(time)}</span>
          ))}
        </div>
        {practitioners.map((practitioner) => (
          <PractitionerColumn
            key={practitioner.id}
            date={date}
            range={range}
            practitioner={practitioner}
            appointments={visible.filter((visit) => visit.practitioner.id === practitioner.id)}
            onSelect={onSelect}
          />
        ))}
        {isNowVisible && (
          <div className="calendar-now-track" aria-hidden="true">
            <div className="calendar-now" style={{ top: place(range, now, now).top }} />
          </div>
        )}
      </div>
    </div>
  )
}

type PractitionerColumnProps = {
  date: string
  range: CalendarRange
  practitioner: PractitionerDto
  appointments: AppointmentDto[]
  onSelect: (appointment: AppointmentDto) => void
}

function PractitionerColumn(props: PractitionerColumnProps) {
  const { date, range, practitioner, appointments, onSelect } = props
  const { id, name, role, absences } = practitioner
  const absence = absences.find(({ from, to }) => from <= date && date <= to)
  const shift = findShift(practitioner, date)
  const timesOff = shift
    ? [place(range, range.startsAt, shift.startsAt), place(range, shift.endsAt, range.endsAt)]
    : [place(range, range.startsAt, range.endsAt)]

  return (
    <section className="calendar-column" data-practitioner={id} aria-label={name}>
      <header>
        <h2>{name}</h2>
        <p title={role}>{absence ? `Away, ${absenceLabels[absence.reason]}` : role}</p>
      </header>
      <div
        className="calendar-day"
        style={{ height: place(range, range.startsAt, range.endsAt).height }}
      >
        {timesOff.map((position) => (
          <div key={position.top} className="calendar-off" style={position} />
        ))}
        <ul>
          {appointments.map((appointment) => (
            <Booking
              key={appointment.id}
              range={range}
              appointment={appointment}
              onSelect={onSelect}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}

type BookingProps = {
  range: CalendarRange
  appointment: AppointmentDto
  onSelect: (appointment: AppointmentDto) => void
}

function Booking({ range, appointment, onSelect }: BookingProps) {
  const { status, patient, service } = appointment
  const startsAt = new Date(appointment.startsAt)
  const endsAt = new Date(appointment.endsAt)
  const position = place(range, startsAt, endsAt)
  const times = `${formatTime(startsAt)} to ${formatTime(endsAt)}`
  const details = status === 'booked' ? service.name : `${service.name} · ${statusLabels[status]}`

  return (
    <li className="booking" style={position}>
      <button
        type="button"
        data-status={status}
        data-short={position.height < 40 || undefined}
        title={`${times}, ${patient.name}, ${details}`}
        onClick={() => onSelect(appointment)}
      >
        <span className="visually-hidden">{times}</span>
        <strong>{patient.name}</strong> <span>{details}</span>
      </button>
    </li>
  )
}
