import { clinicToday, payers, type PatientDto } from '@dermacare/shared'
import type { FormEvent } from 'react'
import { ApiError } from '../../shared/api.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { TextAreaField } from '../../shared/ui/text-area-field.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { payerLabels } from './payer-labels.ts'
import { useRegisterPatient } from './queries.ts'
import './register-form.css'

type RegisterFormProps = {
  name?: string
  onRegistered: (patient: PatientDto) => void
  onCancel: () => void
}

export function RegisterForm({ name, onRegistered, onCancel }: RegisterFormProps) {
  const register = useRegisterPatient()
  const fields = register.error instanceof ApiError ? register.error.fields : {}

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    register.mutate(body, { onSuccess: onRegistered })
  }

  return (
    <form className="register-form" onSubmit={submit} noValidate>
      <ErrorMessage error={register.error} />
      <TextField
        label="Name"
        name="name"
        defaultValue={name}
        autoComplete="off"
        autoFocus
        data-autofocus
        errors={fields.name}
      />
      <TextField
        label="Phone"
        name="phone"
        type="tel"
        placeholder="0700 000 001"
        autoComplete="off"
        errors={fields.phone}
      />
      <TextField
        label="Date of birth"
        name="dateOfBirth"
        type="date"
        max={clinicToday()}
        errors={fields.dateOfBirth}
      />
      <SelectField label="Pays with" name="payer" defaultValue="" errors={fields.payer}>
        <option value="" disabled>
          Choose one
        </option>
        {payers.map((payer) => (
          <option key={payer} value={payer}>
            {payerLabels[payer]}
          </option>
        ))}
      </SelectField>
      <TextAreaField label="Notes for the front desk (optional)" name="notes" rows={2} />
      <div className="register-actions">
        <Button type="submit" variant="main" disabled={register.isPending}>
          Register patient
        </Button>
        <Button onClick={onCancel}>Back</Button>
      </div>
    </form>
  )
}
