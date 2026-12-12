import { formatMoney } from '@dermacare/shared'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { SelectField } from '../../shared/ui/select-field.tsx'
import { useServices } from '../practitioners/queries.ts'
import { useAddBillItem } from './queries.ts'

export function AddItemDialog({ billId, onClose }: { billId: number; onClose: () => void }) {
  const services = useServices()
  const addItem = useAddBillItem(billId)
  const [serviceId, setServiceId] = useState<number>()

  return (
    <Dialog title="Add an item" onClose={onClose}>
      <SelectField
        label="Service"
        value={serviceId ?? ''}
        onChange={({ target }) => setServiceId(Number(target.value))}
        data-autofocus
      >
        <option value="" disabled>
          Choose a service
        </option>
        {services.data.map(({ id, name, price }) => (
          <option key={id} value={id}>
            {name}, {formatMoney(price)}
          </option>
        ))}
      </SelectField>
      <ErrorMessage error={services.error ?? addItem.error} />
      <Button
        variant="main"
        disabled={!serviceId || addItem.isPending}
        onClick={() => serviceId && addItem.mutate(serviceId, { onSuccess: onClose })}
      >
        Add to the bill
      </Button>
    </Dialog>
  )
}
