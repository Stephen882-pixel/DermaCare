import { defineTool } from '@dermacare/assistant'
import { formatTime } from '@dermacare/shared'
import { z } from 'zod'
import { listAppointments, listWaitingPatients } from '../../appointments/index.ts'
import { describeBooking } from './describe.ts'
import { isShortRange, period, shortRangeError } from './period.ts'

const maxBookings = 100

export const listBookings = defineTool({
  name: 'list_bookings',
  description:
    'List the bookings of a day or a period, for everyone or for one practitioner. Includes cancelled bookings and people who did not arrive: look at the status.',
  working: 'Looking at the calendar',
  input: z
    .object({ ...period, practitionerId: z.int().positive().optional() })
    .refine(isShortRange, shortRangeError),
  run: async (filter) => {
    const bookings = await listAppointments(filter)
    return { found: bookings.length, bookings: bookings.slice(0, maxBookings).map(describeBooking) }
  },
})

export const getWaitingRoom = defineTool({
  name: 'get_waiting_room',
  description: 'See who is waiting right now, for whom and for how many minutes, longest first.',
  working: 'Looking at the waiting room',
  input: z.object({}),
  run: async () => {
    const waiting = await listWaitingPatients()
    return {
      found: waiting.length,
      waiting: waiting.map((patient) => ({
        ...describeBooking(patient),
        arrivedAt: patient.checkedInAt && formatTime(new Date(patient.checkedInAt)),
        waitedMinutes: patient.waitedMinutes,
      })),
    }
  },
})
