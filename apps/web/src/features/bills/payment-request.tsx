import { formatMoney, formatPhone, type PaymentRequestDto } from '@dermacare/shared'
import { Link } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { usePaymentRequest, useSendPaymentRequest } from './queries.ts'
import './payment-card.css'

function describeRest({ left, amount }: PaymentRequestDto) {
  return left > amount
    ? `${formatMoney(left - amount)} is left to pay after this.`
    : 'This is everything that is left to pay.'
}

export function PaymentRequest({ id }: { id: number }) {
  const request = usePaymentRequest(id)
  const send = useSendPaymentRequest(id)
  if (request.error) return <ErrorMessage error={request.error} />
  if (!request.data) return <p>Loading the payment request…</p>

  const { billId, patient, amount, status, reference } = request.data

  return (
    <Card aria-label="Payment request" className="payment-card">
      <h3>
        {formatMoney(amount)} from {patient.name}
      </h3>
      {status === 'paid' && (
        <p role="status" className="payment-received">
          Paid by M-Pesa, {reference}.
        </p>
      )}
      {status === 'outdated' && <p>This request is out of date, and was never sent.</p>}
      {status === 'open' && (
        <>
          <p>
            The request goes to {formatPhone(patient.phone)}. {describeRest(request.data)}
          </p>
          <p className="payment-note">
            M-Pesa is simulated here, so it is paid at once and no money moves.
          </p>
          <ErrorMessage error={send.error} />
          <Button variant="main" disabled={send.isPending} onClick={() => send.mutate()}>
            Send payment request
          </Button>
        </>
      )}
      <Link to={`/billing/${billId}`}>Open the bill</Link>
    </Card>
  )
}
