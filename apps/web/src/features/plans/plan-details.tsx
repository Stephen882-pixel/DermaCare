import { formatLongDate, formatShortDate, type PlanDto, type PlanStatus } from '@dermacare/shared'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { usePractitioners } from '../practitioners/queries.ts'
import { absenceLabels } from './absence-reasons.ts'
import { ChangePlan } from './change-plan.tsx'
import { PlanActions } from './plan-actions.tsx'
import { usePlan } from './queries.ts'
import './plan-details.css'

const statusTexts: Record<PlanStatus, string> = {
  open: 'Nothing has changed yet. This plan is waiting for approval.',
  done: 'Carried out. Everyone is moved, and the messages are sent.',
  cancelled: 'This plan was cancelled. Nobody was moved.',
  outdated: 'Something changed after this plan was made, so it can no longer be used.',
  undone: 'This plan was undone. Everyone is back, and corrections are sent.',
}

function describeDays({ from, to }: NonNullable<PlanDto['absence']>) {
  return from === to
    ? `on ${formatLongDate(from)}`
    : `from ${formatShortDate(from)} to ${formatShortDate(to)}`
}

type PlanDetailsProps = { id: string; heading: 'h1' | 'h3'; hasPageTitle?: boolean }

export function PlanDetails({ id, heading: Heading, hasPageTitle }: PlanDetailsProps) {
  const plan = usePlan(id)
  const practitioners = usePractitioners()
  const error = plan.error ?? practitioners.error

  if (error) return <ErrorMessage error={error} />
  if (!plan.data || !practitioners.data) return <p>Loading the plan…</p>

  const { absence, changes, status } = plan.data
  const person = practitioners.data.find((other) => other.id === absence?.practitionerId)
  const title = `Plan for ${changes.length === 1 ? '1 patient' : `${changes.length} patients`}`

  return (
    <div className="plan-details">
      {hasPageTitle && <title>{`${title} · DermaCare`}</title>}
      <header>
        <Heading>{title}</Heading>
        <p>
          {absence
            ? `${person?.name} is ${absenceLabels[absence.reason]} ${describeDays(absence)}.`
            : 'New times that were asked for at the front desk.'}
        </p>
      </header>
      <p className="plan-status">
        {status === 'done' && changes.length === 0
          ? `Carried out. ${person?.name} is marked as away.`
          : statusTexts[status]}
      </p>
      <ChangePlan plan={plan.data} />
      <PlanActions key={plan.data.id} plan={plan.data} />
    </div>
  )
}
