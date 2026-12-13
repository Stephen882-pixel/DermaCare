import { formatClinicTime, type AppointmentDto } from '@dermacare/shared'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { BookingPanel } from '../appointments/booking-panel.tsx'
import './missed-bookings.css'

export function MissedBookings({ bookings }: { bookings: AppointmentDto[] }) {
  const [offered, setOffered] = useState<AppointmentDto>()

  return (
    <Card aria-label="Did not arrive and not booked again">
      <h2>Did not arrive and not booked again</h2>
      {bookings.length === 0 ? (
        <p className="missed-empty">Nobody.</p>
      ) : (
        <ul className="missed-bookings">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <div>
                <Link to={`/patients/${booking.patient.id}`}>{booking.patient.name}</Link>
                <span>
                  {booking.service.name} with {booking.practitioner.name},{' '}
                  {formatClinicTime(new Date(booking.startsAt))}
                </span>
              </div>
              <Button
                aria-label={`Offer ${booking.patient.name} a new time`}
                onClick={() => setOffered(booking)}
              >
                Offer a time
              </Button>
            </li>
          ))}
        </ul>
      )}
      {offered && (
        <BookingPanel
          appointment={offered}
          firstStep="move"
          onChange={setOffered}
          onClose={() => setOffered(undefined)}
        />
      )}
    </Card>
  )
}
