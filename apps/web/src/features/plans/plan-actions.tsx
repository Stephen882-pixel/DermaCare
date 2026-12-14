import { addMinutes, formatTime, undoMinutes, type PlanDto } from '@dermacare/shared'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { usePlanAbsence, usePlanAction } from './queries.ts'
import './plan-actions.css'

export function PlanActions({ plan }: { plan: PlanDto }) {
  const planAction = usePlanAction(plan.id)
  const act = { isPending: planAction.isPending, send: planAction.mutate }

  return (
    <div className="plan-actions">
      <ErrorMessage error={planAction.error} />
      {plan.status === 'open' && <OpenPlanActions plan={plan} {...act} />}
      {plan.status === 'outdated' && plan.absence && <NewPlan absence={plan.absence} />}
      {plan.status === 'done' && <UndoPlan plan={plan} {...act} />}
    </div>
  )
}

type ActionProps = {
  plan: PlanDto
  isPending: boolean
  send: ReturnType<typeof usePlanAction>['mutate']
}

function OpenPlanActions({ plan, isPending, send }: ActionProps) {
  const { length: count } = plan.changes
  const missing = plan.changes.filter(({ to }) => !to).map(({ patient }) => patient.name)
  const sendText = count === 1 ? 'Move 1 and send the message' : `Move ${count} and send messages`

  return (
    <>
      {missing.length > 0 && <p>Choose a time for {missing.join(', ')} first.</p>}
      <div className="plan-buttons">
        <Button
          variant="main"
          disabled={isPending || missing.length > 0}
          onClick={() => send('approve')}
        >
          {count === 0 ? 'Mark as away' : sendText}
        </Button>
        <Button disabled={isPending} onClick={() => send('cancel')}>
          Cancel plan
        </Button>
      </div>
    </>
  )
}

function NewPlan({ absence }: { absence: NonNullable<PlanDto['absence']> }) {
  const navigate = useNavigate()
  const planAbsence = usePlanAbsence()

  return (
    <>
      <ErrorMessage error={planAbsence.error} />
      <Button
        variant="main"
        disabled={planAbsence.isPending}
        onClick={() =>
          planAbsence.mutate(absence, { onSuccess: ({ id }) => navigate(`/plans/${id}`) })
        }
      >
        Make a new plan
      </Button>
    </>
  )
}

function UndoPlan({ plan, isPending, send }: ActionProps) {
  const now = useNow()
  const [isAsking, setIsAsking] = useState(false)
  const undoUntil = addMinutes(new Date(plan.approvedAt!), undoMinutes)
  if (now >= undoUntil) return null

  if (!isAsking) {
    return (
      <div className="plan-buttons">
        <Button onClick={() => setIsAsking(true)}>Undo</Button>
        <p>Possible until {formatTime(undoUntil)}.</p>
      </div>
    )
  }

  return (
    <>
      <p>
        Put everyone back and send a correction? You can read each correction above, under “Message
        to the patient”.
      </p>
      <div className="plan-buttons">
        <Button variant="main" disabled={isPending} onClick={() => send('undo')}>
          Yes, undo it
        </Button>
        <Button onClick={() => setIsAsking(false)}>Keep the plan</Button>
      </div>
    </>
  )
}
