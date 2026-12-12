import {
  clinicDay,
  formatClinicTime,
  type AppointmentDto,
  type AppointmentStatus,
} from '@dermacare/shared'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { BookingTable } from '../appointments/booking-table.tsx'
import { CourseCard } from '../courses/course-card.tsx'
import { NewCourseDialog } from '../courses/new-course-dialog.tsx'
import { useAppointmentsOf } from '../appointments/queries.ts'
import { useBookingDialogs } from '../appointments/use-booking-dialogs.tsx'
import { useUnpaidBillsOf } from '../bills/queries.ts'
import { UnpaidBills } from '../bills/unpaid-bills.tsx'
import { FamilyDialog } from './family-dialog.tsx'
import { PatientDetails } from './patient-details.tsx'
import { PatientForm } from './patient-form.tsx'
import { usePatient } from './queries.ts'
import './patient-page.css'

const closedStatuses: AppointmentStatus[] = ['to_pay', 'done', 'missed', 'cancelled']

function groupCourses(appointments: AppointmentDto[]) {
  const sessions = appointments.filter(
    ({ courseId, status }) => courseId !== null && status !== 'cancelled',
  )
  return Map.groupBy(sessions, ({ courseId }) => courseId)
}

export function PatientPage() {
  const id = useParams().id!
  const now = useNow()
  const [openDialog, setOpenDialog] = useState<'details' | 'family' | 'course'>()
  const patient = usePatient(id)
  const appointments = useAppointmentsOf(id)
  const bills = useUnpaidBillsOf(id)
  const { dialogs, openBooking, startNewBooking } = useBookingDialogs({
    date: clinicDay(now).date,
    patient: patient.data,
    appointments: appointments.data,
  })

  if (patient.error) return <ErrorMessage error={patient.error} />
  if (!patient.data) return <p>Loading the patient…</p>

  const isUpcoming = ({ endsAt, status }: AppointmentDto) =>
    new Date(endsAt) > now && !closedStatuses.includes(status)
  const upcoming = appointments.data?.filter(isUpcoming) ?? []
  const visits = appointments.data?.filter((visit) => !isUpcoming(visit)).toReversed() ?? []
  const [next] = upcoming

  return (
    <>
      <title>{`${patient.data.name} · DermaCare`}</title>
      <header className="patient-header">
        <div>
          <h1>{patient.data.name}</h1>
          {appointments.data && (
            <p>
              {next
                ? `Next booking ${formatClinicTime(new Date(next.startsAt))} with ${next.practitioner.name}`
                : 'No upcoming booking'}
            </p>
          )}
        </div>
        <div className="patient-actions">
          <Button onClick={() => setOpenDialog('details')}>Edit details</Button>
          <Button onClick={() => setOpenDialog('course')}>Book a course</Button>
          <Button variant="main" onClick={startNewBooking}>
            <Icon name="plus" />
            New booking
          </Button>
        </div>
      </header>

      <PatientDetails patient={patient.data} onEditFamily={() => setOpenDialog('family')} />
      <ErrorMessage error={appointments.error ?? bills.error} />

      {bills.data && bills.data.length > 0 && <UnpaidBills bills={bills.data} />}
      {[...groupCourses(appointments.data ?? [])].map(([courseId, sessions]) => (
        <CourseCard key={courseId} sessions={sessions} />
      ))}
      {appointments.data && (
        <>
          <BookingTable
            title="Upcoming bookings"
            emptyText="Nothing booked."
            appointments={upcoming}
            onSelect={openBooking}
          />
          <BookingTable
            title="Visits"
            emptyText="No visits yet."
            appointments={visits}
            onSelect={openBooking}
          />
        </>
      )}
      {patient.data.notes && (
        <Card>
          <h2>Front desk notes</h2>
          <p className="patient-notes">{patient.data.notes}</p>
        </Card>
      )}
      {dialogs}
      {openDialog === 'details' && (
        <Dialog title="Edit details" onClose={() => setOpenDialog(undefined)}>
          <PatientForm
            patient={patient.data}
            onSaved={() => setOpenDialog(undefined)}
            onCancel={() => setOpenDialog(undefined)}
          />
        </Dialog>
      )}
      {openDialog === 'course' && (
        <NewCourseDialog patientId={patient.data.id} onClose={() => setOpenDialog(undefined)} />
      )}
      {openDialog === 'family' && (
        <FamilyDialog patient={patient.data} onClose={() => setOpenDialog(undefined)} />
      )}
    </>
  )
}
