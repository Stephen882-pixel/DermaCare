import type { PatientSummaryDto } from '@dermacare/shared'
import { useState } from 'react'
import { useDebounced } from '../../shared/use-debounced.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { usePatientSearch } from './queries.ts'
import './patient-picker.css'

type PatientPickerProps = {
  value: PatientSummaryDto | null
  onChange: (patient: PatientSummaryDto | null) => void
}

export function PatientPicker({ value, onChange }: PatientPickerProps) {
  const [text, setText] = useState('')
  const search = useDebounced(text.trim())
  const patients = usePatientSearch(search)

  if (value) {
    return (
      <div className="patient-picked">
        <PatientLines patient={value} />
        <Button onClick={() => onChange(null)}>Change</Button>
      </div>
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
      {search && patients.data?.length === 0 && <p>No patient found.</p>}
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
  const relatives = family.map((member) => `${member.relationship}: ${member.name}`)

  return (
    <span className="patient-lines">
      <strong>{name}</strong>
      <span>{[phone, ...relatives].join(' · ')}</span>
    </span>
  )
}
