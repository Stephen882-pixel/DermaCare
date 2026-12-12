import { Link, useNavigate } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useBillsOfVisit, useCreateBill } from './queries.ts'

export function VisitBill({ appointmentId }: { appointmentId: number }) {
  const navigate = useNavigate()
  const bills = useBillsOfVisit(appointmentId)
  const createBill = useCreateBill()

  const error = bills.error ?? createBill.error
  if (error) return <ErrorMessage error={error} />
  if (!bills.data) return null

  const [bill] = bills.data
  if (bill) return <Link to={`/billing/${bill.id}`}>Open the bill</Link>

  return (
    <Button
      variant="main"
      disabled={createBill.isPending}
      onClick={() =>
        createBill.mutate(appointmentId, {
          onSuccess: ({ id }) => navigate(`/billing/${id}`),
        })
      }
    >
      Make a bill
    </Button>
  )
}
