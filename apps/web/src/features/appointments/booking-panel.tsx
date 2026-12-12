import { clinicDay, formatClinicTime, formatTime, type AppointmentDto } from '@dermacare/shared'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatPhone } from '../../shared/format-phone.ts'
import { useNow } from '../../shared/use-now.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Dialog } from '../../shared/ui/dialog.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { VisitBill } from '../bills/visit-bill.tsx'
import { MessageForm } from '../messages/message-form.tsx'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import { MoveForm } from './move-form.tsx'
import { useBookingAction, type BookingAction } from './queries.ts'
import { statusLabels } from './status-labels.ts'
import './booking-panel.css'

type Step = 'actions' | 'move' | 'confirm-cancel' | 'message'

type BookingPanelProps = {
  appointment: AppointmentDto
  firstStep?: Step
  onChange: (appointment: AppointmentDto) => void
  onClose: () => void
}

export function BookingPanel(props: BookingPanelProps) {
  const { appointment, firstStep = 'actions', onChange, onClose } = props
  const [step, setStep] = useState(firstStep)
  const bookingAction = useBookingAction()
  const { id, patient, practitioner, service, status } = appointment

  const act = (action: BookingAction) => bookingAction.mutate({ id, action })
  const cancel = () =>
    bookingAction.mutate({ id, action: 'cancel' }, { onSuccess: () => setStep('message') })

  return (
    <Dialog title={patient.name} onClose={onClose}>
      <dl className="booking-details">
        <dt>Patient</dt>
        <dd>
          <Link to={`/patients/${patient.id}`} onClick={onClose}>
            Open the patient page
          </Link>
        </dd>
        <dt>Time</dt>
        <dd>
          {formatClinicTime(new Date(appointment.startsAt))} to{' '}
          {formatTime(new Date(appointment.endsAt))}
        </dd>
        <dt>Service</dt>
        <dd>{service.name}</dd>
        <dt>With</dt>
        <dd>
          <PractitionerTag {...practitioner} />
          {appointment.onlyWithPractitioner && ' Only wants to see this person'}
        </dd>
        <dt>Phone</dt>
        <dd>{formatPhone(patient.phone)}</dd>
        <dt>Status</dt>
        <dd>{statusLabels[status]}</dd>
      </dl>

      <ErrorMessage error={bookingAction.error} />
      {(status === 'to_pay' || status === 'done') && <VisitBill appointmentId={id} />}

      {step === 'actions' && (
        <div className="booking-actions">
          <VisitActions appointment={appointment} isPending={bookingAction.isPending} onAct={act} />
          {(status === 'booked' || status === 'missed') && (
            <Button onClick={() => setStep('move')}>Move</Button>
          )}
          {status === 'booked' && (
            <>
              <Button onClick={() => setStep('message')}>Write a message</Button>
              <Button onClick={() => setStep('confirm-cancel')}>Cancel booking</Button>
            </>
          )}
        </div>
      )}

      {step === 'move' && (
        <MoveForm
          appointment={appointment}
          onMoved={(moved) => {
            onChange(moved)
            setStep('message')
          }}
          onCancel={() => setStep('actions')}
        />
      )}

      {step === 'confirm-cancel' && (
        <div>
          <p>Cancel this booking? The time becomes free for someone else.</p>
          <div className="booking-actions">
            <Button variant="main" disabled={bookingAction.isPending} onClick={cancel}>
              Yes, cancel it
            </Button>
            <Button onClick={() => setStep('actions')}>Keep it</Button>
          </div>
        </div>
      )}

      {step === 'message' && <MessageForm appointmentId={id} />}
    </Dialog>
  )
}

type VisitActionsProps = {
  appointment: AppointmentDto
  isPending: boolean
  onAct: (action: BookingAction) => void
}

function VisitActions({ appointment, isPending, onAct }: VisitActionsProps) {
  const now = useNow()
  const startsAt = new Date(appointment.startsAt)
  const isToday = clinicDay(startsAt).date === clinicDay(now).date

  const actions: Partial<Record<BookingAction, { label: string; isPossible: boolean }>> = {
    'check-in': { label: 'Check in', isPossible: appointment.status === 'booked' && isToday },
    'call-in': { label: 'Call in', isPossible: appointment.status === 'waiting' },
    finish: { label: 'Finish visit', isPossible: appointment.status === 'with_doctor' },
    missed: {
      label: 'Did not arrive',
      isPossible: appointment.status === 'booked' && startsAt <= now,
    },
  }

  return Object.entries(actions)
    .filter(([, { isPossible }]) => isPossible)
    .map(([action, { label }], index) => (
      <Button
        key={action}
        variant={index === 0 ? 'main' : 'plain'}
        disabled={isPending}
        onClick={() => onAct(action as BookingAction)}
      >
        {label}
      </Button>
    ))
}
