import { clinicToday, payers, type PatientDto } from '@dermacare/shared'
import type { FormEvent } from 'react'
import { ApiError } from '../../shared/api.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { TextAreaField } from '../../shared/ui/text-area-field.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { payerLabels } from './payer-labels.ts'
import { useSavePatient } from './queries.ts'
import './patient-form.css'

type PatientFormProps = {
  patient?: PatientDto
  known?: Partial<PatientDto>
  onChange?: (values: object) => void
  onSaved: (patient: PatientDto) => void
  onCancel?: () => void
}

export function PatientForm({
  patient,
  known = patient,
  onChange,
  onSaved,
  onCancel,
}: PatientFormProps) {
  const save = useSavePatient(patient?.id)
  const fields = save.error instanceof ApiError ? save.error.fields : {}

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const entries = [...new FormData(event.currentTarget)]
    const changed = entries.filter(([key, value]) => patient?.[key as keyof PatientDto] !== value)

    if (patient && changed.length === 0) return onSaved(patient)
    save.mutate(Object.fromEntries(changed), { onSuccess: onSaved })
  }

  return (
    <form
      className="patient-form"
      onChange={(event) => onChange?.(Object.fromEntries(new FormData(event.currentTarget)))}
      onSubmit={submit}
      noValidate
    >
      <ErrorMessage error={save.error} />
      <TextField
        label="Name"
        name="name"
        defaultValue={known?.name}
        autoComplete="off"
        autoFocus={Boolean(onCancel)}
        data-autofocus
        errors={fields.name}
      />
      <TextField
        label="Phone"
        name="phone"
        type="tel"
        placeholder="0700 000 001"
        defaultValue={known?.phone}
        autoComplete="off"
        errors={fields.phone}
      />
      <TextField
        label="Date of birth"
        name="dateOfBirth"
        type="date"
        max={clinicToday()}
        defaultValue={known?.dateOfBirth}
        errors={fields.dateOfBirth}
      />
      <SelectField
        label="Pays with"
        name="payer"
        defaultValue={known?.payer ?? ''}
        errors={fields.payer}
      >
        <option value="" disabled>
          Choose one
        </option>
        {payers.map((payer) => (
          <option key={payer} value={payer}>
            {payerLabels[payer]}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        label="Notes for the front desk (optional)"
        name="notes"
        rows={2}
        defaultValue={known?.notes}
      />
      <div className="patient-form-actions">
        <Button type="submit" variant="main" disabled={save.isPending}>
          {patient ? 'Save details' : 'Register patient'}
        </Button>
        {onCancel && <Button onClick={onCancel}>Back</Button>}
      </div>
    </form>
  )
}
