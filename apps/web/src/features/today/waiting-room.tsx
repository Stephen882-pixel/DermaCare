import { formatTime } from '@dermacare/shared'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useBookingAction } from '../appointments/queries.ts'
import { PractitionerTag } from '../practitioners/practitioner-tag.tsx'
import type { WaitingPatient } from './waiting.ts'
import './waiting-room.css'

const longWaitMinutes = 25

type WaitingRoomProps = { waiting: WaitingPatient[]; heading?: 'h2' | 'h3' }

export function WaitingRoom({ waiting, heading: Heading = 'h2' }: WaitingRoomProps) {
  const bookingAction = useBookingAction()

  return (
    <Card className="waiting-room" aria-label="Waiting room">
      <header>
        <Heading>Waiting room</Heading>
        {waiting.length > 0 && <p>Longest wait first</p>}
      </header>
      <ErrorMessage error={bookingAction.error} />
      {waiting.length === 0 ? (
        <p className="waiting-room-empty">Nobody is waiting.</p>
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Patient</th>
                <th scope="col">Checked in</th>
                <th scope="col">Seeing</th>
                <th scope="col">Waiting</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {waiting.map(({ appointment, arrivedAt, minutes }) => (
                <tr key={appointment.id}>
                  <th scope="row">{appointment.patient.name}</th>
                  <td className="waiting-room-arrival">Arrived {formatTime(arrivedAt)}</td>
                  <td>
                    <PractitionerTag {...appointment.practitioner} />
                  </td>
                  <td className="waiting-room-wait" data-long={minutes > longWaitMinutes}>
                    {minutes} min
                  </td>
                  <td>
                    <Button
                      aria-label={`Call in ${appointment.patient.name}`}
                      disabled={bookingAction.isPending}
                      onClick={() =>
                        bookingAction.mutate({ id: appointment.id, action: 'call-in' })
                      }
                    >
                      Call in
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
