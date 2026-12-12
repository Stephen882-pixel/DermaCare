import { clinicDay, formatMoney, formatShortDate, type BillDto } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import { payerLabels } from '../patients/payer-labels.ts'
import { paymentMethodLabels } from './payment-method-labels.ts'
import './bill-summary.css'

export function BillSummary({ bill }: { bill: BillDto }) {
  return (
    <Card aria-label="What is left to pay">
      <dl className="bill-summary">
        <div>
          <dt>Total</dt>
          <dd>{formatMoney(bill.total)}</dd>
        </div>
        {bill.payer !== 'self' && (
          <div>
            <dt>{payerLabels[bill.payer]} pays</dt>
            <dd>− {formatMoney(bill.insurancePays)}</dd>
          </div>
        )}
        {bill.payments.map(({ id, method, amount, reference, paidAt }) => (
          <div key={id}>
            <dt>
              Paid on {formatShortDate(clinicDay(new Date(paidAt)).date)},{' '}
              {paymentMethodLabels[method]}
              {reference && ` ${reference}`}
            </dt>
            <dd>− {formatMoney(amount)}</dd>
          </div>
        ))}
        <div className="bill-left">
          <dt>Left to pay</dt>
          <dd>{formatMoney(bill.left)}</dd>
        </div>
      </dl>
      {bill.payer !== 'self' && (
        <p className="bill-note">What insurance pays is invented for this demo.</p>
      )}
    </Card>
  )
}
