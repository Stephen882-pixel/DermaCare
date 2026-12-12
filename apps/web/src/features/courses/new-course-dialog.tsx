import { clinicToday, type ServiceDto, type SlotDto } from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { SlotPicker } from '../appointments/slot-picker.tsx'
import { useServices } from '../practitioners/queries.ts'
import { CourseDates } from './course-dates.tsx'
import './new-course-dialog.css'

const maxSessions = 12
const maxGapWeeks = 12

const numbersFrom = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index)

type NewCourseDialogProps = { patientId: number; onClose: () => void }

export function NewCourseDialog({ patientId, onClose }: NewCourseDialogProps) {
  const services = useServices()
  const courseServices = services.data.filter(({ minGapDays }) => minGapDays !== null)
  const [serviceId, setServiceId] = useState<number>()
  const service = courseServices.find(({ id }) => id === serviceId)

  return (
    <Dialog title="Book a course" onClose={onClose}>
      <ErrorMessage error={services.error} />
      <SelectField
        label="Treatment"
        value={serviceId ?? ''}
        onChange={({ target }) => setServiceId(Number(target.value))}
        data-autofocus
      >
        <option value="" disabled>
          Choose a treatment
        </option>
        {courseServices.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </SelectField>
      {service && (
        <CoursePlanner
          key={service.id}
          patientId={patientId}
          service={service}
          onBooked={onClose}
        />
      )}
    </Dialog>
  )
}

type CoursePlannerProps = { patientId: number; service: ServiceDto; onBooked: () => void }

function CoursePlanner({ patientId, service, onBooked }: CoursePlannerProps) {
  const minGapWeeks = Math.ceil(service.minGapDays! / 7)
  const [sessions, setSessions] = useState(6)
  const [gapWeeks, setGapWeeks] = useState(minGapWeeks)
  const [firstSlot, setFirstSlot] = useState<SlotDto | null>(null)
  const [isShowingDates, setIsShowingDates] = useState(false)

  if (firstSlot && isShowingDates) {
    return (
      <CourseDates
        plan={{
          patientId,
          practitionerId: firstSlot.practitioner.id,
          serviceId: service.id,
          firstSessionAt: firstSlot.startsAt,
          sessions,
          gapWeeks,
        }}
        price={service.price}
        onBooked={onBooked}
        onBack={() => setIsShowingDates(false)}
      />
    )
  }

  return (
    <>
      <div className="course-fields">
        <SelectField
          label="Sessions"
          value={sessions}
          onChange={({ target }) => setSessions(Number(target.value))}
        >
          {numbersFrom(2, maxSessions).map((count) => (
            <option key={count}>{count}</option>
          ))}
        </SelectField>
        <SelectField
          label="Weeks between sessions"
          value={gapWeeks}
          onChange={({ target }) => setGapWeeks(Number(target.value))}
        >
          {numbersFrom(minGapWeeks, maxGapWeeks).map((weeks) => (
            <option key={weeks}>{weeks}</option>
          ))}
        </SelectField>
      </div>
      <h3>First session</h3>
      <SlotPicker
        serviceId={service.id}
        patientId={patientId}
        firstDate={clinicToday()}
        value={firstSlot}
        onChange={setFirstSlot}
      />
      <Button variant="main" disabled={!firstSlot} onClick={() => setIsShowingDates(true)}>
        {firstSlot ? `See all ${sessions} dates` : 'Choose the first session'}
      </Button>
    </>
  )
}
