import {
  findShift,
  formatTime,
  type AppointmentDto,
  type AppointmentStatus,
  type PractitionerDto,
} from '@dermacare/shared'
import { useNow } from '../../shared/use-now.ts'
import { findRange, listRows, place, type CalendarRange } from './calendar-layout.ts'
import './calendar.css'

const statusLabels: Record<AppointmentStatus, string> = {
  booked: '',
  waiting: 'Waiting',
  with_doctor: 'In the room',
  to_pay: 'To pay',
  done: 'Done',
  missed: 'Did not arrive',
  cancelled: 'Cancelled',
}

type CalendarProps = {
  date: string
  practitioners: PractitionerDto[]
  appointments: AppointmentDto[]
}

export function Calendar({ date, practitioners, appointments }: CalendarProps) {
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
}

function PractitionerColumn({ date, range, practitioner, appointments }: PractitionerColumnProps) {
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
        <p>{absence ? `Away, ${absence.reason === 'sick' ? 'sick' : 'on leave'}` : role}</p>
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
            <Booking key={appointment.id} range={range} appointment={appointment} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function Booking({ range, appointment }: { range: CalendarRange; appointment: AppointmentDto }) {
  const { status, patient, service } = appointment
  const startsAt = new Date(appointment.startsAt)
  const endsAt = new Date(appointment.endsAt)
  const position = place(range, startsAt, endsAt)
  const times = `${formatTime(startsAt)} to ${formatTime(endsAt)}`
  const details = [service.name, statusLabels[status]].filter(Boolean).join(' · ')

  return (
    <li
      className="booking"
      data-status={status}
      data-short={position.height < 40 || undefined}
      style={position}
      title={`${times}, ${patient.name}, ${details}`}
    >
      <span className="visually-hidden">{times}</span>
      <strong>{patient.name}</strong> <span>{details}</span>
    </li>
  )
}
