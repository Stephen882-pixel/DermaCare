import { addDays } from '@dermacare/shared'
import { Button } from '../../shared/ui/button.tsx'
import './day-picker.css'

type DayPickerProps = { date: string; today: string; onChange: (date: string) => void }

export function DayPicker({ date, today, onChange }: DayPickerProps) {
  return (
    <div className="day-picker">
      <Button aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}>
        ‹
      </Button>
      <Button disabled={date === today} onClick={() => onChange(today)}>
        Today
      </Button>
      <Button aria-label="Next day" onClick={() => onChange(addDays(date, 1))}>
        ›
      </Button>
      <input
        type="date"
        aria-label="Go to a day"
        value={date}
        onChange={({ target }) => target.value && onChange(target.value)}
      />
    </div>
  )
}
