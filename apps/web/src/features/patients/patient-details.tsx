import { clinicToday, type PatientDto } from '@dermacare/shared'
import { Link } from 'react-router'
import { formatPhone } from '../../shared/format-phone.ts'
import { Card } from '../../shared/ui/card.tsx'
import { findAge } from './age.ts'
import { relationshipLabels } from './format-family.ts'
import { payerLabels } from './payer-labels.ts'
import './patient-details.css'

type PatientDetailsProps = { patient: PatientDto; onEditFamily: () => void }

export function PatientDetails({ patient, onEditFamily }: PatientDetailsProps) {
  return (
    <Card>
      <dl className="patient-details">
        <div>
          <dt>Age</dt>
          <dd>{findAge(patient.dateOfBirth, clinicToday())}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{formatPhone(patient.phone)}</dd>
        </div>
        <div>
          <dt>Pays with</dt>
          <dd>{payerLabels[patient.payer]}</dd>
        </div>
        <div>
          <dt>Family</dt>
          {patient.family.map(({ id, name, relationship }) => (
            <dd key={id}>
              {relationshipLabels[relationship]}: <Link to={`/patients/${id}`}>{name}</Link>
            </dd>
          ))}
          <dd>
            <button type="button" className="patient-details-edit" onClick={onEditFamily}>
              Change family
            </button>
          </dd>
        </div>
      </dl>
    </Card>
  )
}
