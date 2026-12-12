import { formatClinicTime, type AppointmentDto } from '@dermacare/shared'
import { useNavigate } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import { useCreateBill } from './queries.ts'

export function UnbilledVisits({ visits }: { visits: AppointmentDto[] }) {
  const navigate = useNavigate()
  const createBill = useCreateBill()

  return (
    <Card className="table-card" aria-label="Not billed yet">
      <h2>Not billed yet</h2>
      <ErrorMessage error={createBill.error} />
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Patient</th>
              <th scope="col">Service</th>
              <th scope="col">Seen by</th>
              <th scope="col">Visit</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visits.map(({ id, patient, service, practitioner, startsAt }) => (
              <tr key={id}>
                <th scope="row">{patient.name}</th>
                <td>{service.name}</td>
                <td>
                  <PractitionerTag {...practitioner} />
                </td>
                <td>{formatClinicTime(new Date(startsAt))}</td>
                <td className="table-number">
                  <Button
                    aria-label={`Make a bill for ${patient.name}`}
                    disabled={createBill.isPending}
                    onClick={() =>
                      createBill.mutate(id, {
                        onSuccess: (bill) => navigate(`/billing/${bill.id}`),
                      })
                    }
                  >
                    Make a bill
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
