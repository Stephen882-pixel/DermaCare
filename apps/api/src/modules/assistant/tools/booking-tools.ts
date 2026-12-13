import { z } from 'zod'
import { listAppointments, listWaitingPatients } from '../../appointments/index.ts'
import { describeBooking } from './describe.ts'
import { defineTool } from './tool.ts'

const maxBookings = 100

export const listBookings = defineTool({
  name: 'list_bookings',
  description:
    'List the bookings of a day or a period, for everyone or for one practitioner. Includes cancelled bookings and people who did not arrive: look at the status.',
  working: 'Looking at the calendar',
  input: z.object({
    from: z.iso.date().describe('First day, as YYYY-MM-DD'),
    to: z.iso.date().describe('Last day, as YYYY-MM-DD. The same as "from" for one day'),
    practitionerId: z.int().positive().optional(),
  }),
  run: async (period) => {
    const bookings = await listAppointments(period)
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
      waiting: waiting.map((patient) => ({
        ...describeBooking(patient),
        waitedMinutes: patient.waitedMinutes,
      })),
    }
  },
})
