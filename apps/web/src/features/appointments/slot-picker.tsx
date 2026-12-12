import {
  addDays,
  clinicDay,
  clinicToday,
  formatShortDate,
  formatTime,
  formatWeekday,
  type SlotDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import { usePractitioners } from '../practitioners/queries.ts'
import { useSlots } from './queries.ts'
import './slot-picker.css'

const daysShown = 7
const partsOfDay = {
  any: { label: 'Any time' },
  morning: { label: 'Morning', before: '12:00' },
  afternoon: { label: 'Afternoon', after: '12:00' },
}
type PartOfDay = keyof typeof partsOfDay

const dateOf = (slot: SlotDto) => clinicDay(new Date(slot.startsAt)).date
const isSameSlot = (a: SlotDto | null, b: SlotDto) =>
  a?.startsAt === b.startsAt && a.practitioner.id === b.practitioner.id

type SlotPickerProps = {
  serviceId: number
  patientId: number
  ignoredAppointmentId?: number
  firstDate: string
  practitionerId?: number
  isPractitionerFixed?: boolean
  value: SlotDto | null
  onChange: (slot: SlotDto | null) => void
}

export function SlotPicker(props: SlotPickerProps) {
  const { serviceId, patientId, ignoredAppointmentId, isPractitionerFixed, value, onChange } = props
  const [from, setFrom] = useState(props.firstDate)
  const [chosenDate, setChosenDate] = useState<string>()
  const [practitionerId, setPractitionerId] = useState(props.practitionerId)
  const [partOfDay, setPartOfDay] = useState<PartOfDay>('any')

  const { after, before } = { after: undefined, before: undefined, ...partsOfDay[partOfDay] }
  const practitioners = usePractitioners()
  const slots = useSlots({
    serviceId,
    patientId,
    practitionerId,
    ignoredAppointmentId,
    from,
    to: addDays(from, daysShown - 1),
    after,
    before,
  })

  const today = clinicToday()
  const weekBefore = addDays(from, -daysShown)
  const freeDates = new Set(slots.data?.map(dateOf))
  const date = chosenDate && freeDates.has(chosenDate) ? chosenDate : [...freeDates][0]
  const offering = practitioners.data?.filter(({ services }) =>
    services.some(({ id }) => id === serviceId),
  )
  const groups = offering
    ?.map(({ id, name }) => ({
      id,
      name,
      times: slots.data?.filter((slot) => slot.practitioner.id === id && dateOf(slot) === date),
    }))
    .filter(({ times }) => times?.length)

  function change(update: () => void) {
    update()
    onChange(null)
  }

  return (
    <div className="slot-picker">
      <div className="slot-picker-filters">
        <SelectField
          label="With"
          value={practitionerId ?? ''}
          disabled={isPractitionerFixed}
          onChange={({ target }) =>
            change(() => setPractitionerId(target.value ? Number(target.value) : undefined))
          }
        >
          <option value="">Anyone who does this</option>
          {offering?.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Time of day"
          value={partOfDay}
          onChange={({ target }) => change(() => setPartOfDay(target.value as PartOfDay))}
        >
          {Object.entries(partsOfDay).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="slot-picker-weeks">
        <Button
          disabled={from <= today}
          onClick={() => change(() => setFrom(weekBefore > today ? weekBefore : today))}
        >
          Earlier
        </Button>
        <span>
          {formatShortDate(from)} to {formatShortDate(addDays(from, daysShown - 1))}
        </span>
        <Button onClick={() => change(() => setFrom(addDays(from, daysShown)))}>Later</Button>
      </div>

      <div className="slot-picker-days" role="group" aria-label="Day">
        {Array.from({ length: daysShown }, (_, index) => addDays(from, index)).map((day) => (
          <button
            key={day}
            type="button"
            className="pill"
            aria-pressed={day === date}
            disabled={!freeDates.has(day)}
            onClick={() => change(() => setChosenDate(day))}
          >
            <span>{formatWeekday(day)}</span> {formatShortDate(day)}
          </button>
        ))}
      </div>

      <ErrorMessage error={slots.error} />
      {slots.isPending && <p>Looking for free times…</p>}
      {slots.data?.length === 0 && <p>No free times in these {daysShown} days.</p>}

      <div className="slot-picker-times">
        {groups?.map(({ id, name, times }) => (
          <div key={id} role="group" aria-label={name}>
            <PractitionerTag id={id} name={name} />
            <div className="slot-picker-pills">
              {times?.map((slot) => (
                <button
                  key={slot.startsAt}
                  type="button"
                  className="pill"
                  aria-pressed={isSameSlot(value, slot)}
                  onClick={() => onChange(slot)}
                >
                  {formatTime(new Date(slot.startsAt))}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
