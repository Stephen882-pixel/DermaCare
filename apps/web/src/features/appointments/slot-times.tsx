import { formatTime, type SlotDto } from '@dermacare/shared'
import { Pill } from '../../shared/ui/pill.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import './slot-times.css'

type SlotTimesProps = {
  slots: SlotDto[]
  value?: SlotDto | null
  onChoose: (slot: SlotDto) => void
}

export function SlotTimes({ slots, value, onChoose }: SlotTimesProps) {
  const groups = [...Map.groupBy(slots, ({ practitioner }) => practitioner.id).values()]
    .map((times) => ({ ...times[0].practitioner, times }))
    .sort((a, b) => a.id - b.id)

  return (
    <div className="slot-times">
      {groups.map(({ id, name, times }) => (
        <div key={id} role="group" aria-label={name}>
          <PractitionerTag id={id} name={name} />
          <div className="slot-times-pills">
            {times.map((slot) => (
              <Pill
                key={slot.startsAt}
                isPressed={value?.startsAt === slot.startsAt && value.practitioner.id === id}
                onClick={() => onChoose(slot)}
              >
                {formatTime(new Date(slot.startsAt))}
              </Pill>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
