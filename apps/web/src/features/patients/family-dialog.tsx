import {
  relationships,
  type PatientDto,
  type PatientSummaryDto,
  type Relationship,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { relationshipLabels } from './format-family.ts'
import { PatientPicker } from './patient-picker.tsx'
import { useLinkFamily, useUnlinkFamily } from './queries.ts'
import './family-dialog.css'

export function FamilyDialog({ patient, onClose }: { patient: PatientDto; onClose: () => void }) {
  const [relative, setRelative] = useState<PatientSummaryDto | null>(null)
  const [relationship, setRelationship] = useState<Relationship | ''>('')
  const link = useLinkFamily(patient.id)
  const unlink = useUnlinkFamily(patient.id)

  function addRelative() {
    if (!relative || !relationship) return
    link.mutate(
      { relativeId: relative.id, relationship },
      {
        onSuccess: () => {
          setRelative(null)
          setRelationship('')
        },
      },
    )
  }

  return (
    <Dialog title={`Family of ${patient.name}`} onClose={onClose}>
      {patient.family.length > 0 && (
        <ul className="family-list">
          {patient.family.map(({ id, name, relationship }) => (
            <li key={id}>
              <span>
                {relationshipLabels[relationship]}: <strong>{name}</strong>
              </span>
              <Button
                aria-label={`Remove ${name}`}
                disabled={unlink.isPending}
                onClick={() => unlink.mutate(id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ErrorMessage error={unlink.error} />

      <h3>Add a family member</h3>
      <PatientPicker value={relative} onChange={setRelative} />
      {relative && (
        <SelectField
          label={`Who is ${relative.name} to ${patient.name}?`}
          value={relationship}
          onChange={({ target }) => setRelationship(target.value as Relationship)}
        >
          <option value="" disabled>
            Choose one
          </option>
          {relationships.map((option) => (
            <option key={option} value={option}>
              {relationshipLabels[option]}
            </option>
          ))}
        </SelectField>
      )}
      <ErrorMessage error={link.error} />
      <Button
        variant="main"
        disabled={!relative || !relationship || link.isPending}
        onClick={addRelative}
      >
        Add to the family
      </Button>
    </Dialog>
  )
}
