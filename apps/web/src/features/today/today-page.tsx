import { clinicDay, findShift, formatLongDate, formatTime } from '@dermacare/shared'
import { useSearchParams } from 'react-router'
import { useNow } from '../../shared/use-now.ts'
import { Card } from '../../shared/ui/card.tsx'
import { useAppointmentsOn } from '../appointments/queries.ts'
import { usePractitioners } from '../practitioners/queries.ts'
import { Calendar } from './calendar.tsx'
import { DayPicker } from './day-picker.tsx'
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
        <DayPicker
          date={date}
          today={today}
          onChange={(newDate) => setParams(newDate === today ? {} : { date: newDate })}
        />
      </header>

      <Card>
        {error && <p role="alert">{error.message}</p>}
        {!error && !(practitioners.data && appointments.data) && <p>Loading the calendar…</p>}
        {practitioners.data && appointments.data && (
          <Calendar
            date={date}
            practitioners={practitioners.data}
            appointments={appointments.data}
          />
        )}
      </Card>
    </>
  )
}
