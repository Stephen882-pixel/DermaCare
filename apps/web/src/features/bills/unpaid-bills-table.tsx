import { addDays, clinicDay, clinicToday, formatMoney, type BillDto } from '@dermacare/shared'
import { Link } from 'react-router'
import { Card } from '../../shared/ui/card.tsx'

function daysOpen({ createdAt }: BillDto) {
  const { date } = clinicDay(new Date(createdAt))
  const today = clinicToday()
  let days = 0
  while (addDays(date, days) < today) days++
  return days
}

function describeAge(bill: BillDto) {
  const days = daysOpen(bill)
  if (days === 0) return 'Today'
  return days === 1 ? '1 day' : `${days} days`
}

export function UnpaidBillsTable({ title, bills }: { title: string; bills: BillDto[] }) {
  return (
    <Card className="table-card" aria-label={title}>
      <h2>{title}</h2>
      {bills.length === 0 ? (
        <p>Everything is paid.</p>
      ) : (
        <div className="table-scroll">
          <table className="table table-narrow">
            <thead>
              <tr>
                <th scope="col">Patient</th>
                <th scope="col" className="table-optional">
                  For
                </th>
                <th scope="col" className="table-number">
                  Left to pay
                </th>
                <th scope="col" className="table-number">
                  Open for
                </th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id}>
                  <th scope="row">
                    <Link to={`/billing/${bill.id}`}>{bill.patient.name}</Link>
                  </th>
                  <td className="table-optional">
                    {bill.items.map(({ service }) => service.name).join(', ')}
                  </td>
                  <td className="table-number">{formatMoney(bill.left)}</td>
                  <td className="table-number">{describeAge(bill)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
