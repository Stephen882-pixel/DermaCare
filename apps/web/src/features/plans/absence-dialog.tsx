import { addDays, type AbsenceReason } from '@dermacare/shared'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '../../shared/api.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Pill } from '../../shared/ui/pill.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { usePractitioners } from '../practitioners/queries.ts'
import { usePlanAbsence } from './queries.ts'
import './absence-dialog.css'

const maxDays = 31
const reasons: { value: AbsenceReason; label: string }[] = [
  { value: 'sick', label: 'Sick' },
  { value: 'leave', label: 'On leave' },
]

type AbsenceDialogProps = { date: string; today: string; onClose: () => void }

export function AbsenceDialog({ date, today, onClose }: AbsenceDialogProps) {
  const navigate = useNavigate()
  const practitioners = usePractitioners()
  const planAbsence = usePlanAbsence()
  const [practitionerId, setPractitionerId] = useState<number>()
  const [reason, setReason] = useState<AbsenceReason>('sick')
  const [from, setFrom] = useState(date > today ? date : today)
  const [to, setTo] = useState(from)
  const fields = planAbsence.error instanceof ApiError ? planAbsence.error.fields : {}

  function changeFrom(newFrom: string) {
    setFrom(newFrom)
    if (to < newFrom) setTo(newFrom)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!practitionerId) return
    planAbsence.mutate(
      { practitionerId, from, to, reason },
      { onSuccess: ({ id }) => navigate(`/plans/${id}`) },
    )
  }

  return (
    <Dialog title="Someone is away" onClose={onClose}>
      <form className="absence-form" onSubmit={submit} noValidate>
        <SelectField
          label="Who"
          value={practitionerId ?? ''}
          onChange={({ target }) => setPractitionerId(Number(target.value))}
          data-autofocus
        >
          <option value="" disabled>
            Choose a person
          </option>
          {practitioners.data?.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <div className="absence-pair" role="group" aria-label="Why">
          {reasons.map(({ value, label }) => (
            <Pill key={value} isPressed={value === reason} onClick={() => setReason(value)}>
              {label}
            </Pill>
          ))}
        </div>
        <div className="absence-pair">
          <TextField
            label="First day"
            type="date"
            min={today}
            value={from}
            onChange={({ target }) => changeFrom(target.value)}
            errors={fields.from}
          />
          <TextField
            label="Last day"
            type="date"
            min={from}
            max={from && addDays(from, maxDays - 1)}
            value={to}
            onChange={({ target }) => setTo(target.value)}
            errors={fields.to}
          />
        </div>
        <p>You will see a plan for the patients first. Nothing changes until you approve it.</p>
        <ErrorMessage error={practitioners.error ?? planAbsence.error} />
        <Button
          type="submit"
          variant="main"
          disabled={!practitionerId || !from || !to || planAbsence.isPending}
        >
          Make a plan
        </Button>
      </form>
    </Dialog>
  )
}
