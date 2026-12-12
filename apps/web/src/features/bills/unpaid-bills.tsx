import { formatDateWithYear, formatMoney, type BillDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import './unpaid-bills.css'

export function UnpaidBills({ bills }: { bills: BillDto[] }) {
  return (
    <Card aria-label="Unpaid bills">
      <h2>Unpaid bills</h2>
      <ul className="unpaid-bills">
        {bills.map(({ id, createdAt, items, left, patientPays }) => (
          <li key={id}>
            <div>
              <strong>{items.map(({ service }) => service.name).join(', ')}</strong>
              <span>{formatDateWithYear(new Date(createdAt))}</span>
            </div>
            <div>
              <strong>{formatMoney(left)} left</strong>
              <span>of {formatMoney(patientPays)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
