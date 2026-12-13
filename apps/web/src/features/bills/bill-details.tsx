import { formatClinicTime } from '@dermacare/shared'
import { Link } from 'react-router'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { BillSummary } from './bill-summary.tsx'
import { useBill } from './queries.ts'
import './bill-details.css'

export function BillDetails({ id }: { id: string }) {
  const bill = useBill(id)
  if (bill.error) return <ErrorMessage error={bill.error} />
  if (!bill.data) return <p>Loading the bill…</p>

  const { patient, visit, left } = bill.data

  return (
    <div className="bill-details">
      <header>
        <h3>Bill for {patient.name}</h3>
        <p>
          Visit on {formatClinicTime(new Date(visit.startsAt))} with {visit.practitioner.name}.{' '}
          <Link to={`/billing/${id}`}>{left > 0 ? 'Take a payment' : 'Open the bill'}</Link>
        </p>
      </header>
      <BillSummary bill={bill.data} hasItems />
    </div>
  )
}
