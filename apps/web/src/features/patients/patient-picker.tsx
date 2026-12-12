import type { PatientSummaryDto } from '@dermacare/shared'
import { useState } from 'react'
import { formatPhone } from '../../shared/format-phone.ts'
import { useDebounced } from '../../shared/use-debounced.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { formatFamily } from './format-family.ts'
import { usePatientSearch } from './queries.ts'
import { RegisterForm } from './register-form.tsx'
import './patient-picker.css'

type PatientPickerProps = {
  value: PatientSummaryDto | null
  onChange: (patient: PatientSummaryDto | null) => void
}

export function PatientPicker({ value, onChange }: PatientPickerProps) {
  const [text, setText] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const search = useDebounced(text.trim())
  const patients = usePatientSearch(search, { enabled: search !== '' })

  if (value) {
    return (
      <div className="patient-picked">
        <PatientLines patient={value} />
        <Button onClick={() => onChange(null)}>Change</Button>
      </div>
    )
  }

  if (isRegistering) {
    return (
      <RegisterForm
        name={text.trim()}
        onRegistered={(patient) => {
          setIsRegistering(false)
          onChange(patient)
        }}
        onCancel={() => setIsRegistering(false)}
      />
    )
  }

  return (
    <div className="patient-picker">
      <TextField
        label="Patient"
        type="search"
        placeholder="Name, phone or a family member"
        autoComplete="off"
        data-autofocus
        value={text}
        onChange={({ target }) => setText(target.value)}
      />
      <ErrorMessage error={patients.error} />
      {search && patients.data?.length === 0 && (
        <div className="patient-not-found">
          <p>No patient found.</p>
          <Button onClick={() => setIsRegistering(true)}>Register a new patient</Button>
        </div>
      )}
      {search && patients.data && patients.data.length > 0 && (
        <ul aria-label="Patients found">
          {patients.data.map((patient) => (
            <li key={patient.id}>
              <button type="button" onClick={() => onChange(patient)}>
                <PatientLines patient={patient} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PatientLines({ patient: { name, phone, family } }: { patient: PatientSummaryDto }) {
  return (
    <span className="patient-lines">
      <strong>{name}</strong>
      <span>{[formatPhone(phone), formatFamily(family)].filter(Boolean).join(' · ')}</span>
    </span>
  )
}
