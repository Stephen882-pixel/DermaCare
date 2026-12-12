import { formatClinicTime } from '@dermacare/shared'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { AddItemDialog } from './add-item-dialog.tsx'
import { BillItems } from './bill-items.tsx'
import { BillSummary } from './bill-summary.tsx'
import { PaymentCard } from './payment-card.tsx'
import { useBill, useUnpaidBills } from './queries.ts'
import { UnpaidBillsTable } from './unpaid-bills-table.tsx'
import './bill-page.css'

export function BillPage() {
  const bill = useBill(useParams().id!)
  const unpaid = useUnpaidBills()
  const [isAdding, setIsAdding] = useState(false)

  if (bill.error) return <ErrorMessage error={bill.error} />
  if (!bill.data) return <p>Loading the bill…</p>

  const { id, patient, visit, left } = bill.data
  const others = unpaid.data?.filter((other) => other.id !== id)

  return (
    <>
      <title>{`Bill for ${patient.name} · DermaCare`}</title>
      <header className="bill-header">
        <div>
          <h1>
            Bill for <Link to={`/patients/${patient.id}`}>{patient.name}</Link>
          </h1>
          <p>
            {visit.service.name} with {visit.practitioner.name},{' '}
            {formatClinicTime(new Date(visit.startsAt))}
          </p>
        </div>
        {left > 0 ? (
          <Button onClick={() => setIsAdding(true)}>
            <Icon name="plus" />
            Add item
          </Button>
        ) : (
          <strong className="bill-paid">Paid</strong>
        )}
      </header>

      <BillItems bill={bill.data} />
      <BillSummary bill={bill.data} />
      <PaymentCard key={id} bill={bill.data} />
      {others && others.length > 0 && (
        <UnpaidBillsTable title="Other unpaid bills" bills={others} />
      )}
      {isAdding && <AddItemDialog billId={id} onClose={() => setIsAdding(false)} />}
    </>
  )
}
