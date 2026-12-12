import { formatMoney, paymentMethods, type BillDto, type PaymentMethod } from '@dermacare/shared'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../shared/api.ts'
import { formatPhone } from '../../shared/format-phone.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Pill } from '../../shared/ui/pill.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { paymentMethodLabels } from './payment-method-labels.ts'
import { useTakePayment } from './queries.ts'
import './payment-card.css'

export function PaymentCard({ bill }: { bill: BillDto }) {
  const takePayment = useTakePayment(bill.id)
  const received = takePayment.data && takePayment.variables
  if (bill.left === 0 && !received) return null

  return (
    <Card aria-label="Payment" className="payment-card">
      <h2>{bill.left > 0 ? 'Take a payment' : 'Everything is paid'}</h2>
      {received && (
        <p role="status" className="payment-received">
          {formatMoney(received.amount)} received, {paymentMethodLabels[received.method]}.
        </p>
      )}
      {bill.left > 0 && <PaymentForm key={bill.left} bill={bill} takePayment={takePayment} />}
    </Card>
  )
}

type PaymentFormProps = { bill: BillDto; takePayment: ReturnType<typeof useTakePayment> }

function PaymentForm({ bill, takePayment }: PaymentFormProps) {
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [amount, setAmount] = useState(String(bill.left))
  const { error, isPending } = takePayment
  const fields = error instanceof ApiError ? error.fields : {}

  function submit(event: FormEvent) {
    event.preventDefault()
    takePayment.mutate({ method, amount: Number(amount) })
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="payment-methods" role="group" aria-label="How the patient pays">
        {paymentMethods.map((option) => (
          <Pill key={option} isPressed={option === method} onClick={() => setMethod(option)}>
            {paymentMethodLabels[option]}
          </Pill>
        ))}
      </div>
      <TextField
        label="Amount, KES"
        type="number"
        inputMode="numeric"
        min={1}
        max={bill.left}
        value={amount}
        onChange={({ target }) => setAmount(target.value)}
        errors={fields.amount}
      />
      {method === 'mpesa' && (
        <p className="payment-note">
          The request goes to {formatPhone(bill.patient.phone)}. M-Pesa is simulated here, so it is
          paid at once and no money moves.
        </p>
      )}
      <ErrorMessage error={error} />
      <Button type="submit" variant="main" disabled={isPending}>
        {method === 'mpesa' ? 'Send payment request' : 'Take payment'}
      </Button>
    </form>
  )
}
