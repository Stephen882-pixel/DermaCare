import {
  clinicDay,
  formatShortDate,
  formatWeekday,
  type SlotDto,
  type SlotSearchDto,
} from '@dermacare/shared'
import { useState } from 'react'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Pill } from '../../shared/ui/pill.tsx'
import { useSlotSearch } from './queries.ts'
import { SlotTimes } from './slot-times.tsx'
import './free-times.css'

const dateOf = ({ startsAt }: SlotDto) => clinicDay(new Date(startsAt)).date

function explain({ slots, patient, isMove }: SlotSearchDto) {
  if (slots.length === 0) return 'Nothing is free any more. Ask for another day.'
  if (!patient) return 'Choose a time.'
  return isMove
    ? `Choose a new time for ${patient.name}.`
    : `Choose a time to book it for ${patient.name}.`
}

type FreeTimesProps = { searchId: number; onChoose: (slot: SlotDto) => void }

export function FreeTimes({ searchId, onChoose }: FreeTimesProps) {
  const [chosenDate, setChosenDate] = useState<string>()
  const search = useSlotSearch(searchId)
  if (search.error) return <ErrorMessage error={search.error} />
  if (!search.data) return <p>Looking for free times…</p>

  const days = Map.groupBy(search.data.slots, dateOf)
  const date = chosenDate && days.has(chosenDate) ? chosenDate : [...days.keys()][0]

  return (
    <Card aria-label="Free times">
      <div className="free-times">
        <h3>{search.data.service.name}</h3>
        <p>{explain(search.data)}</p>
        <div className="free-times-days" role="group" aria-label="Day">
          {[...days.keys()].map((day) => (
            <Pill key={day} isPressed={day === date} onClick={() => setChosenDate(day)}>
              {formatWeekday(day)} {formatShortDate(day)}
            </Pill>
          ))}
        </div>
        <SlotTimes key={date} slots={days.get(date) ?? []} onChoose={onChoose} />
      </div>
    </Card>
  )
}
