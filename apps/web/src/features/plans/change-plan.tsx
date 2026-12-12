import {
  clinicDay,
  formatShortDate,
  formatTime,
  formatWeekday,
  type PlanChangeDto,
  type PlanDto,
} from '@dermacare/shared'
import { Link } from 'react-router'
import { Card } from '../../shared/ui/card.tsx'
import './change-plan.css'

function describeTime(startsAt: string, knownDate: string | null) {
  const instant = new Date(startsAt)
  const { date } = clinicDay(instant)
  const time = formatTime(instant)
  return date === knownDate ? time : `${formatWeekday(date)} ${formatShortDate(date)}, ${time}`
}

export function ChangePlan({ plan }: { plan: PlanDto }) {
  const { from, to } = plan.absence
  const onlyDate = from === to ? from : null

  return (
    <Card aria-label="Patients in this plan">
      {plan.changes.length === 0 ? (
        <p>Nobody has a booking to move.</p>
      ) : (
        <ul className="change-plan">
          {plan.changes.map((change) => (
            <Change key={change.id} change={change} onlyDate={onlyDate} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function Change({ change, onlyDate }: { change: PlanChangeDto; onlyDate: string | null }) {
  const { patient, service, from, to, reason, message } = change

  return (
    <li>
      <div className="change-patient">
        <Link to={`/patients/${patient.id}`}>{patient.name}</Link>
        <span>{service.name}</span>
      </div>
      <div className="change-times">
        <p>
          <span className="visually-hidden">From </span>
          <s>{describeTime(from.startsAt, onlyDate)}</s>{' '}
          {to ? (
            <>
              <span className="visually-hidden">to </span>
              <strong data-practitioner={to.practitioner.id}>
                {describeTime(to.startsAt, onlyDate)}, {to.practitioner.name}
              </strong>
            </>
          ) : (
            <strong className="change-missing">No new time yet</strong>
          )}
        </p>
        <p className="change-reason">{reason}</p>
        {message && (
          <details>
            <summary>Message to the patient</summary>
            <p>{message}</p>
          </details>
        )}
      </div>
    </li>
  )
}
