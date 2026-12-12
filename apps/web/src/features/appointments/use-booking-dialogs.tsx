import type { AppointmentDto, PatientSummaryDto } from '@dermacare/shared'
import { useState } from 'react'
import { BookingPanel } from './booking-panel.tsx'
import { NewBookingDialog } from './new-booking-dialog.tsx'

type Options = { date: string; patient?: PatientSummaryDto; appointments?: AppointmentDto[] }

export function useBookingDialogs({ date, patient, appointments }: Options) {
  const [opened, setOpened] = useState<AppointmentDto>()
  const [newId, setNewId] = useState<number>()
  const [isBooking, setIsBooking] = useState(false)
  const selected = appointments?.find(({ id }) => id === opened?.id) ?? opened

  const dialogs = (
    <>
      {isBooking && (
        <NewBookingDialog
          date={date}
          patient={patient}
          onBooked={(appointment) => {
            setIsBooking(false)
            setNewId(appointment.id)
            setOpened(appointment)
          }}
          onClose={() => setIsBooking(false)}
        />
      )}
      {selected && (
        <BookingPanel
          key={selected.id}
          appointment={selected}
          firstStep={selected.id === newId && selected.status === 'booked' ? 'message' : 'actions'}
          onChange={setOpened}
          onClose={() => {
            setOpened(undefined)
            setNewId(undefined)
          }}
        />
      )}
    </>
  )

  return { dialogs, openBooking: setOpened, startNewBooking: () => setIsBooking(true) }
}
