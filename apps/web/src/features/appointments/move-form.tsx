import {
  clinicDay,
  clinicToday,
  formatClinicTime,
  type AppointmentDto,
  type SlotDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useMoveBooking } from './queries.ts'
import { SlotPicker } from './slot-picker.tsx'

type MoveFormProps = {
  appointment: AppointmentDto
  onMoved: (appointment: AppointmentDto) => void
  onCancel: () => void
}

export function MoveForm({ appointment, onMoved, onCancel }: MoveFormProps) {
  const { id, service, patient, practitioner, onlyWithPractitioner } = appointment
  const [slot, setSlot] = useState<SlotDto | null>(null)
  const move = useMoveBooking(id)

  const today = clinicToday()
  const isSameTime =
    slot?.startsAt === appointment.startsAt && slot.practitioner.id === practitioner.id
  const bookedDate = clinicDay(new Date(appointment.startsAt)).date

  return (
    <div className="move-form">
      <SlotPicker
        serviceId={service.id}
        patientId={patient.id}
        ignoredAppointmentId={id}
        firstDate={bookedDate > today ? bookedDate : today}
        practitionerId={practitioner.id}
        isPractitionerFixed={onlyWithPractitioner}
        value={slot}
        onChange={setSlot}
      />
      <ErrorMessage error={move.error} />
      <div className="booking-actions">
        <Button
          variant="main"
          disabled={!slot || isSameTime || move.isPending}
          onClick={() => slot && move.mutate(slot, { onSuccess: onMoved })}
        >
          {!slot && 'Choose a time'}
          {slot && isSameTime && 'This is the current time'}
          {slot && !isSameTime && `Move to ${formatClinicTime(new Date(slot.startsAt))}`}
        </Button>
        <Button onClick={onCancel}>Back</Button>
      </div>
    </div>
  )
}
