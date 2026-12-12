import { formatAmount, type BillDto } from '@dermacare/shared'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useRemoveBillItem } from './queries.ts'

export function BillItems({ bill }: { bill: BillDto }) {
  const removeItem = useRemoveBillItem(bill.id)
  const canRemove = bill.left > 0 && bill.items.length > 1

  return (
    <Card className="table-card" aria-label="Items">
      <ErrorMessage error={removeItem.error} />
      <div className="table-scroll">
        <table className="table table-narrow">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="table-number">
                Amount, KES
              </th>
              <th scope="col" className="table-number">
                Insurance pays, KES
              </th>
              {canRemove && (
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {bill.items.map(({ id, service, price, insurancePays }) => (
              <tr key={id}>
                <th scope="row">{service.name}</th>
                <td className="table-number">{formatAmount(price)}</td>
                <td className="table-number">{formatAmount(insurancePays)}</td>
                {canRemove && (
                  <td className="table-number">
                    <Button
                      aria-label={`Remove ${service.name}`}
                      disabled={removeItem.isPending}
                      onClick={() => removeItem.mutate(id)}
                    >
                      Remove
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td className="table-number">{formatAmount(bill.total)}</td>
              <td className="table-number">{formatAmount(bill.insurancePays)}</td>
              {canRemove && <td />}
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  )
}
