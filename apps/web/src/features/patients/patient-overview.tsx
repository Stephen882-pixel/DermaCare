import { clinicToday, formatPhone } from '@dermacare/shared'
import { Link } from 'react-router'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useNow } from '../../shared/use-now.ts'
import { BookingList } from '../appointments/booking-list.tsx'
import { useAppointmentsOf } from '../appointments/queries.ts'
import { useUnpaidBillsOf } from '../bills/queries.ts'
import { UnpaidBills } from '../bills/unpaid-bills.tsx'
import { findAge } from './age.ts'
import { payerLabels } from './payer-labels.ts'
import { usePatient } from './queries.ts'
import { splitBookings } from './split-bookings.ts'
import './patient-overview.css'

export function PatientOverview({ id }: { id: string }) {
  const now = useNow()
  const patient = usePatient(id)
  const appointments = useAppointmentsOf(id)
  const bills = useUnpaidBillsOf(id)

  const error = patient.error ?? appointments.error ?? bills.error
  if (error) return <ErrorMessage error={error} />
  if (!patient.data || !appointments.data || !bills.data) return <p>Loading the patient…</p>

  const { name, dateOfBirth, phone, payer } = patient.data
  const { upcoming, visits } = splitBookings(appointments.data, now)

  return (
    <div className="patient-overview">
      <header>
        <h3>{name}</h3>
        <p>
          Age {findAge(dateOfBirth, clinicToday())}, {formatPhone(phone)}, {payerLabels[payer]}.{' '}
          <Link to={`/patients/${id}`}>Open the patient</Link>
        </p>
      </header>
      {bills.data.length > 0 && <UnpaidBills bills={bills.data} heading="h4" />}
      <BookingList title="Upcoming bookings" emptyText="Nothing booked." appointments={upcoming} />
      <BookingList title="Latest visits" emptyText="No visits yet." appointments={visits} />
    </div>
  )
}
