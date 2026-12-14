import { addDays, clinicDay, findMonday, formatMoney } from '@dermacare/shared'
import { Link } from 'react-router'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useNow } from '../../shared/use-now.ts'
import { formatWait } from './numbers-table.tsx'
import { useOverview } from './queries.ts'
import { WeekChart } from './week-chart.tsx'
import { listOpenDays, nameWeek } from './week.ts'
import './week-overview.css'

export function WeekOverview({ monday }: { monday: string }) {
  const thisMonday = findMonday(clinicDay(useNow()).date)
  const overview = useOverview(monday, addDays(monday, 6))
  if (overview.error) return <ErrorMessage error={overview.error} />
  if (!overview.data) return <p>Adding up the numbers…</p>

  const { total, days } = overview.data

  return (
    <div className="week-overview">
      <header>
        <h3>{nameWeek(monday, thisMonday)}</h3>
        <p>
          {total.patientsSeen} patients seen, {total.missed} did not arrive. Average wait{' '}
          {formatWait(total.averageWaitMinutes)}, {formatMoney(total.collected)} collected.{' '}
          <Link to={`/overview?week=${monday}`}>Open the overview</Link>
        </p>
      </header>
      <WeekChart days={listOpenDays(days)} heading="h4" />
    </div>
  )
}
