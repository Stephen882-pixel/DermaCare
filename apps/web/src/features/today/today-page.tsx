import { clinicDay, findShift, formatLongDate, formatTime } from '@dermacare/shared'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { useAppointmentsOn } from '../appointments/queries.ts'
import { useBookingDialogs } from '../appointments/use-booking-dialogs.tsx'
import { AbsenceDialog } from '../plans/index.ts'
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

  const [isPlanningAbsence, setIsPlanningAbsence] = useState(false)
  const practitioners = usePractitioners()
  const appointments = useAppointmentsOn(date)
  const waiting = date === today && appointments.data ? listWaiting(appointments.data, now) : null
  const { dialogs, openBooking, startNewBooking } = useBookingDialogs({
    date,
    appointments: appointments.data,
  })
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
          <Button onClick={() => setIsPlanningAbsence(true)}>Someone is away</Button>
          <Button variant="main" onClick={startNewBooking}>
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
            onSelect={openBooking}
          />
        )}
      </Card>

      {waiting && <WaitingRoom waiting={waiting} />}
      {dialogs}
      {isPlanningAbsence && (
        <AbsenceDialog date={date} today={today} onClose={() => setIsPlanningAbsence(false)} />
      )}
    </>
  )
}
