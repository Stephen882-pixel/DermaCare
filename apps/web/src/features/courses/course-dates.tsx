import {
  clinicDay,
  formatMoney,
  formatShortDate,
  formatTime,
  formatWeekday,
  type CourseSessionDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Pill } from '../../shared/ui/pill.tsx'
import { useBookCourse, useCoursePreview, type CoursePlan } from './queries.ts'
import './course-dates.css'

const otherTimesShown = 6

type CourseDatesProps = {
  plan: CoursePlan
  price: number
  planId?: number
  onBooked?: () => void
  onBack?: () => void
}

export function CourseDates({ plan, price, planId, onBooked, onBack }: CourseDatesProps) {
  const preview = useCoursePreview(plan)
  const book = useBookCourse(planId)
  const [chosen, setChosen] = useState<Record<string, string>>({})

  if (preview.error) return <ErrorMessage error={preview.error} />
  if (!preview.data) return <p>Working out the dates…</p>

  const { sessions } = preview.data
  const startTimes = sessions.map(({ startsAt, isFree, otherTimes }) =>
    isFree ? startsAt : otherTimes.find((other) => other.startsAt === chosen[startsAt])?.startsAt,
  )
  const clashes = sessions.filter(({ isFree }) => !isFree).length
  const knownTimes = startTimes.filter((time) => time !== undefined)
  const isComplete = knownTimes.length === sessions.length

  function submit() {
    const { patientId, practitionerId, serviceId } = plan
    book.mutate(
      { patientId, practitionerId, serviceId, startTimes: knownTimes },
      { onSuccess: onBooked },
    )
  }

  return (
    <>
      <p>
        {clashes === 0
          ? 'Every date is free.'
          : `${clashes === 1 ? 'One date is' : `${clashes} dates are`} taken at that time. Choose another time.`}
      </p>
      <ul className="course-dates">
        {sessions.map((session, index) => (
          <CourseDate
            key={session.startsAt}
            session={session}
            time={startTimes[index]}
            onChoose={(time) => setChosen({ ...chosen, [session.startsAt]: time })}
          />
        ))}
      </ul>
      <p className="course-total">
        <span>
          {sessions.length} sessions at {formatMoney(price)}
        </span>
        <strong>{formatMoney(price * sessions.length)}</strong>
      </p>
      <ErrorMessage error={book.error} />
      <div className="course-buttons">
        <Button variant="main" disabled={!isComplete || book.isPending} onClick={submit}>
          Book {sessions.length} sessions
        </Button>
        {onBack && <Button onClick={onBack}>Back</Button>}
      </div>
    </>
  )
}

type CourseDateProps = {
  session: CourseSessionDto
  time: string | undefined
  onChoose: (time: string) => void
}

function CourseDate({ session, time, onChoose }: CourseDateProps) {
  const { date } = clinicDay(new Date(session.startsAt))
  const label = `${formatWeekday(date)} ${formatShortDate(date)}`
  const otherTimes = session.otherTimes
    .slice(0, otherTimesShown)
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))

  return (
    <li>
      <div>
        <strong>{label}</strong>
        <span>{time ? formatTime(new Date(time)) : 'Choose a time'}</span>
      </div>
      {!session.isFree && otherTimes.length === 0 && (
        <p>Nothing is free on this day. Choose another first session.</p>
      )}
      {otherTimes.length > 0 && (
        <div className="course-other-times" role="group" aria-label={`Other times on ${label}`}>
          {otherTimes.map(({ startsAt }) => (
            <Pill key={startsAt} isPressed={startsAt === time} onClick={() => onChoose(startsAt)}>
              {formatTime(new Date(startsAt))}
            </Pill>
          ))}
        </div>
      )}
    </li>
  )
}
