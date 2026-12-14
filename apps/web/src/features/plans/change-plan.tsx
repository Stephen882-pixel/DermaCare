import {
  clinicDay,
  formatShortDate,
  formatTime,
  formatWeekday,
  type PlanChangeDto,
  type PlanDto,
  type PlanStatus,
} from '@dermacare/shared'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { EditChangeDialog } from './edit-change-dialog.tsx'
import './change-plan.css'

function describeTime(startsAt: string, knownDate: string | null) {
  const instant = new Date(startsAt)
  const { date } = clinicDay(instant)
  const time = formatTime(instant)
  return date === knownDate ? time : `${formatWeekday(date)} ${formatShortDate(date)}, ${time}`
}

export function ChangePlan({ plan }: { plan: PlanDto }) {
  const { absence } = plan
  const onlyDate = absence && absence.from === absence.to ? absence.from : null
  const [edited, setEdited] = useState<PlanChangeDto>()

  return (
    <Card aria-label="Patients in this plan">
      {plan.changes.length === 0 ? (
        <p>Nobody has a booking to move.</p>
      ) : (
        <ul className="change-plan">
          {plan.changes.map((change) => (
            <Change
              key={change.id}
              change={change}
              onlyDate={onlyDate}
              status={plan.status}
              onEdit={() => setEdited(change)}
            />
          ))}
        </ul>
      )}
      {edited && (
        <EditChangeDialog planId={plan.id} change={edited} onClose={() => setEdited(undefined)} />
      )}
    </Card>
  )
}

type ChangeProps = {
  change: PlanChangeDto
  onlyDate: string | null
  status: PlanStatus
  onEdit: () => void
}

function Change({ change, onlyDate, status, onEdit }: ChangeProps) {
  const { patient, service, from, to, reason, message, undoMessage } = change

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
            {status === 'done' && <p>Correction, if this is undone: {undoMessage}</p>}
            {status === 'undone' && <p>Correction, after it was undone: {undoMessage}</p>}
          </details>
        )}
      </div>
      {status === 'open' && (
        <Button aria-label={`Change ${patient.name}`} onClick={onEdit}>
          Change
        </Button>
      )}
    </li>
  )
}
