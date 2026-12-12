import {
  clinicDay,
  findShift,
  formatLongDate,
  formatTime,
  type AppointmentDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { BookingPanel } from '../appointments/booking-panel.tsx'
import { NewBookingDialog } from '../appointments/new-booking-dialog.tsx'
import { useAppointmentsOn } from '../appointments/queries.ts'
import { usePractitioners } from '../practitioners/queries.ts'
import { Calendar } from './calendar.tsx'
import { DayNumbers } from './day-numbers.tsx'
import { DayPicker } from './day-picker.tsx'
import { WaitingRoom } from './waiting-room.tsx'
import { listWaiting } from './waiting.ts'
import './today-page.css'

function readDate(params: URLSearchParams) {
  const date = params.get('date') ?? ''
  const isValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date))
  return isValid ? date : null
}

export function TodayPage() {
  const now = useNow()
  const today = clinicDay(now).date
  const [params, setParams] = useSearchParams()
  const date = readDate(params) ?? today

  const practitioners = usePractitioners()
  const appointments = useAppointmentsOn(date)
  const waiting = date === today && appointments.data ? listWaiting(appointments.data, now) : null
  const [opened, setOpened] = useState<AppointmentDto>()
  const [newId, setNewId] = useState<number>()
  const [isBooking, setIsBooking] = useState(false)
  const selected = appointments.data?.find(({ id }) => id === opened?.id) ?? opened
  const error = practitioners.error ?? appointments.error

  const shifts = practitioners.data?.flatMap((person) => findShift(person, date) ?? []) ?? []
  const closesAt = new Date(Math.max(...shifts.map(({ endsAt }) => endsAt.getTime())))

  return (
    <>
      <title>Today · DermaCare</title>
      <header className="today-header">
        <div>
          <h1>{formatLongDate(date)}</h1>
          <p>
            {date === today && `It is ${formatTime(now)}. `}
            {practitioners.data &&
              (shifts.length > 0
                ? `The clinic closes at ${formatTime(closesAt)}.`
                : 'The clinic is closed.')}
          </p>
        </div>
        <div className="today-actions">
          <DayPicker
            date={date}
            today={today}
            onChange={(newDate) => setParams(newDate === today ? {} : { date: newDate })}
          />
          <Button variant="main" onClick={() => setIsBooking(true)}>
            <Icon name="plus" />
            New booking
          </Button>
        </div>
      </header>

      {appointments.data && <DayNumbers appointments={appointments.data} waiting={waiting} />}

      <Card>
        <ErrorMessage error={error} />
        {!error && !(practitioners.data && appointments.data) && <p>Loading the calendar…</p>}
        {practitioners.data && appointments.data && (
          <Calendar
            date={date}
            practitioners={practitioners.data}
            appointments={appointments.data}
            onSelect={setOpened}
          />
        )}
      </Card>

      {waiting && <WaitingRoom waiting={waiting} />}
      {isBooking && (
        <NewBookingDialog
          date={date}
          onBooked={(appointment) => {
            setIsBooking(false)
            setNewId(appointment.id)
            setOpened(appointment)
          }}
          onClose={() => setIsBooking(false)}
        />
      )}
      {selected && (
        <BookingPanel
          key={selected.id}
          appointment={selected}
          firstStep={selected.id === newId && selected.status === 'booked' ? 'message' : 'actions'}
          onChange={setOpened}
          onClose={() => {
            setOpened(undefined)
            setNewId(undefined)
          }}
        />
      )}
    </>
  )
}
