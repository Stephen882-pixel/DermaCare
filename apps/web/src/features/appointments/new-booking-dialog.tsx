import {
  clinicToday,
  formatClinicTime,
  type AppointmentDto,
  type PatientSummaryDto,
  type SlotDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Pill } from '../../shared/ui/pill.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { PatientPicker } from '../patients/patient-picker.tsx'
import { usePractitioners } from '../practitioners/queries.ts'
import { useAddWalkIn, useBook } from './queries.ts'
import { SlotPicker } from './slot-picker.tsx'
import './new-booking-dialog.css'

type NewBookingDialogProps = {
  date: string
  patient?: PatientSummaryDto
  onBooked: (appointment: AppointmentDto) => void
  onClose: () => void
}

export function NewBookingDialog(props: NewBookingDialogProps) {
  const { date, onBooked, onClose } = props
  const [patient, setPatient] = useState(props.patient ?? null)
  const [serviceId, setServiceId] = useState<number>()
  const [isWalkIn, setIsWalkIn] = useState(false)
  const practitioners = usePractitioners()

  const offered = practitioners.data?.flatMap(({ services }) => services) ?? []
  const services = [...new Map(offered.map((service) => [service.id, service])).values()]
  const today = clinicToday()

  return (
    <Dialog title="New booking" onClose={onClose}>
      <PatientPicker value={patient} onChange={setPatient} />
      <SelectField
        label="Service"
        value={serviceId ?? ''}
        onChange={({ target }) => setServiceId(Number(target.value))}
      >
        <option value="" disabled>
          Choose a service
        </option>
        {services.map(({ id, name, durationMinutes }) => (
          <option key={id} value={id}>
            {name}, {durationMinutes} min
          </option>
        ))}
      </SelectField>
      <ErrorMessage error={practitioners.error} />

      {patient && serviceId && (
        <>
          <div className="new-booking-kind" role="group" aria-label="When">
            <Pill isPressed={!isWalkIn} onClick={() => setIsWalkIn(false)}>
              Choose a time
            </Pill>
            <Pill isPressed={isWalkIn} onClick={() => setIsWalkIn(true)}>
              Walk-in, here now
            </Pill>
          </div>
          {isWalkIn ? (
            <WalkInForm
              key={serviceId}
              patientId={patient.id}
              serviceId={serviceId}
              onBooked={onBooked}
            />
          ) : (
            <TimeForm
              key={`${patient.id}-${serviceId}`}
              patientId={patient.id}
              serviceId={serviceId}
              firstDate={date > today ? date : today}
              onBooked={onBooked}
            />
          )}
        </>
      )}
    </Dialog>
  )
}

type FormProps = {
  patientId: number
  serviceId: number
  onBooked: (appointment: AppointmentDto) => void
}

function TimeForm({
  patientId,
  serviceId,
  firstDate,
  onBooked,
}: FormProps & { firstDate: string }) {
  const [slot, setSlot] = useState<SlotDto | null>(null)
  const [onlyWithPractitioner, setOnlyWithPractitioner] = useState(false)
  const book = useBook()

  function submit() {
    if (!slot) return
    const { startsAt, practitioner } = slot
    book.mutate(
      { patientId, serviceId, practitionerId: practitioner.id, startsAt, onlyWithPractitioner },
      { onSuccess: onBooked },
    )
  }

  return (
    <>
      <SlotPicker
        serviceId={serviceId}
        patientId={patientId}
        firstDate={firstDate}
        value={slot}
        onChange={setSlot}
      />
      <label className="new-booking-only">
        <input
          type="checkbox"
          checked={onlyWithPractitioner}
          onChange={({ target }) => setOnlyWithPractitioner(target.checked)}
        />
        Only wants to see {slot?.practitioner.name ?? 'this practitioner'}
      </label>
      <ErrorMessage error={book.error} />
      <Button variant="main" disabled={!slot || book.isPending} onClick={submit}>
        {slot ? `Book ${formatClinicTime(new Date(slot.startsAt))}` : 'Choose a time'}
      </Button>
    </>
  )
}

function WalkInForm({ patientId, serviceId, onBooked }: FormProps) {
  const [practitionerId, setPractitionerId] = useState<number>()
  const practitioners = usePractitioners()
  const addWalkIn = useAddWalkIn()

  return (
    <>
      <SelectField
        label="With"
        value={practitionerId ?? ''}
        onChange={({ target }) =>
          setPractitionerId(target.value ? Number(target.value) : undefined)
        }
      >
        <option value="">Whoever is free first</option>
        {practitioners.data
          ?.filter(({ services }) => services.some(({ id }) => id === serviceId))
          .map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
      </SelectField>
      <p>The patient gets the first free time today, and is checked in at once.</p>
      <ErrorMessage error={addWalkIn.error} />
      <Button
        variant="main"
        disabled={addWalkIn.isPending}
        onClick={() =>
          addWalkIn.mutate({ patientId, serviceId, practitionerId }, { onSuccess: onBooked })
        }
      >
        Add to the waiting room
      </Button>
    </>
  )
}
