import type { PatientSummaryDto } from '@dermacare/shared'
import { formatPhone } from '../../shared/format-phone.ts'
import { formatFamily } from './format-family.ts'

export function PatientTable({ patients }: { patients: PatientSummaryDto[] }) {
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Phone</th>
            <th scope="col">Family</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((patient) => (
            <tr key={patient.id}>
              <th scope="row">{patient.name}</th>
              <td>{formatPhone(patient.phone)}</td>
              <td>{formatFamily(patient.family)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
