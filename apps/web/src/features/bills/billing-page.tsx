import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useUnbilledVisits, useUnpaidBills } from './queries.ts'
import { UnbilledVisits } from './unbilled-visits.tsx'
import { UnpaidBillsTable } from './unpaid-bills-table.tsx'

export function BillingPage() {
  const unbilled = useUnbilledVisits()
  const unpaid = useUnpaidBills()
  const error = unbilled.error ?? unpaid.error

  return (
    <>
      <title>Billing · DermaCare</title>
      <h1>Billing</h1>
      <ErrorMessage error={error} />
      {!error && !(unbilled.data && unpaid.data) && <p>Loading the bills…</p>}
      {unbilled.data && unbilled.data.length > 0 && <UnbilledVisits visits={unbilled.data} />}
      {unpaid.data && <UnpaidBillsTable title="Unpaid bills" bills={unpaid.data} />}
    </>
  )
}
