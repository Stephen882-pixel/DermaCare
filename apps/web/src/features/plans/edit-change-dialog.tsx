import {
  clinicDay,
  clinicToday,
  formatClinicTime,
  type PlanChangeDto,
  type SlotDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SlotPicker } from '../appointments/slot-picker.tsx'
import { useEditChange } from './queries.ts'

type EditChangeDialogProps = { planId: number; change: PlanChangeDto; onClose: () => void }

export function EditChangeDialog({ planId, change, onClose }: EditChangeDialogProps) {
  const { id, appointmentId, patient, service, from, to, onlyWithPractitioner } = change
  const [slot, setSlot] = useState<SlotDto | null>(null)
  const editChange = useEditChange(planId, id)

  const today = clinicToday()
  const { date } = clinicDay(new Date((to ?? from).startsAt))

  return (
    <Dialog title={`New time for ${patient.name}`} onClose={onClose}>
      <SlotPicker
        slotsPath={`/plans/${planId}/changes/${id}/slots`}
        serviceId={service.id}
        patientId={patient.id}
        ignoredAppointmentId={appointmentId}
        firstDate={date > today ? date : today}
        practitionerId={onlyWithPractitioner ? from.practitioner.id : undefined}
        isPractitionerFixed={onlyWithPractitioner}
        value={slot}
        onChange={setSlot}
      />
      <ErrorMessage error={editChange.error} />
      <Button
        variant="main"
        disabled={!slot || editChange.isPending}
        onClick={() => slot && editChange.mutate(slot, { onSuccess: onClose })}
      >
        {slot ? `Plan ${formatClinicTime(new Date(slot.startsAt))}` : 'Choose a time'}
      </Button>
    </Dialog>
  )
}
