import { addDays, clinicDay, findMonday, formatLongDate, formatMoney } from '@dermacare/shared'
import { useSearchParams } from 'react-router'
import { readDate } from '../../shared/read-date.ts'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { NumberCard } from '../../shared/ui/number-card.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import { MissedBookings } from './missed-bookings.tsx'
import { formatWait, NumbersTable } from './numbers-table.tsx'
import { useOverview } from './queries.ts'
import { WeekChart } from './week-chart.tsx'
import { listOpenDays, nameWeek } from './week.ts'
import './overview-page.css'

export function OverviewPage() {
  const thisMonday = findMonday(clinicDay(useNow()).date)
  const [params, setParams] = useSearchParams()
  const monday = findMonday(readDate(params, 'week') ?? thisMonday)
  const overview = useOverview(monday, addDays(monday, 6))

  const lastDay = overview.data && listOpenDays(overview.data.days).at(-1)?.date
  const showWeek = (week: string) => setParams(week === thisMonday ? {} : { week })

  return (
    <>
      <title>Overview · DermaCare</title>
      <header className="overview-header">
        <div>
          <h1>{nameWeek(monday, thisMonday)}</h1>
          <p>
            {formatLongDate(monday)} to {formatLongDate(lastDay ?? addDays(monday, 5))}
          </p>
        </div>
        <div className="overview-weeks">
          <Button onClick={() => showWeek(addDays(monday, -7))}>Previous week</Button>
          {monday !== thisMonday && (
            <>
              <Button onClick={() => showWeek(addDays(monday, 7))}>Next week</Button>
              <Button onClick={() => showWeek(thisMonday)}>This week</Button>
            </>
          )}
        </div>
      </header>
      <ErrorMessage error={overview.error} />
      {overview.isPending && <p>Adding up the numbers…</p>}
      {overview.data && <Overview overview={overview.data} />}
    </>
  )
}

type OverviewProps = { overview: NonNullable<ReturnType<typeof useOverview>['data']> }

function Overview({ overview }: OverviewProps) {
  const { total, practitioners, missedWithoutNewBooking } = overview
  const days = listOpenDays(overview.days)

  return (
    <>
      <NumberCard
        numbers={[
          { label: 'patients seen', value: total.patientsSeen },
          { label: 'collected', value: formatMoney(total.collected) },
          { label: 'average wait', value: formatWait(total.averageWaitMinutes) },
          {
            label: 'did not arrive',
            value: `${total.missed} of ${total.missed + total.patientsSeen}`,
          },
        ]}
      />
      <WeekChart days={days} />
      <NumbersTable
        title="By practitioner"
        firstColumn="Practitioner"
        rows={practitioners.map(({ id, name, ...numbers }) => ({
          ...numbers,
          key: id,
          name: <PractitionerTag id={id} name={name} />,
        }))}
      />
      <NumbersTable
        title="By day"
        firstColumn="Day"
        rows={days.map(({ date, ...numbers }) => ({
          ...numbers,
          key: date,
          name: formatLongDate(date),
        }))}
      />
      <MissedBookings bookings={missedWithoutNewBooking} />
    </>
  )
}
