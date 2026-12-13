import { formatWeekday } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import type { Day } from './week.ts'
import './week-chart.css'

const tallestBar = 180

export function WeekChart({ days }: { days: Day[] }) {
  const most = Math.max(...days.map(({ patientsSeen }) => patientsSeen))

  return (
    <Card aria-label="Patients seen each day">
      <h2>Patients seen each day</h2>
      <ol className="week-chart">
        {days.map(({ date, patientsSeen }) => (
          <li key={date} data-busiest={patientsSeen > 0 && patientsSeen === most}>
            <strong>{patientsSeen}</strong>
            <div style={{ height: most > 0 ? (patientsSeen / most) * tallestBar : 0 }} />
            <span>{formatWeekday(date)}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
