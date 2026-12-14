import { formatWeekday } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import type { Day } from './week.ts'
import './week-chart.css'

const tallestBar = 180

type WeekChartProps = { days: Day[]; heading?: 'h2' | 'h4' }

export function WeekChart({ days, heading: Heading = 'h2' }: WeekChartProps) {
  const most = Math.max(...days.map(({ patientsSeen }) => patientsSeen))

  return (
    <Card aria-label="Patients seen each day">
      <Heading>Patients seen each day</Heading>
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
