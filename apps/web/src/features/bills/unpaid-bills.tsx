import { formatDateWithYear, formatMoney, type BillDto } from '@dermacare/shared'
import { Link } from 'react-router'
import { Card } from '../../shared/ui/card.tsx'
import '../../shared/ui/line-list.css'

type UnpaidBillsProps = { bills: BillDto[]; heading?: 'h2' | 'h4' }

export function UnpaidBills({ bills, heading: Heading = 'h2' }: UnpaidBillsProps) {
  return (
    <Card aria-label="Unpaid bills">
      <Heading>Unpaid bills</Heading>
      <ul className="line-list">
        {bills.map(({ id, createdAt, items, left, patientPays }) => (
          <li key={id}>
            <div>
              <Link to={`/billing/${id}`}>
                {items.map(({ service }) => service.name).join(', ')}
              </Link>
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
