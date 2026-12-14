import { defineTool } from '@dermacare/assistant'
import { clinicInstant } from '@dermacare/shared'
import createError from 'http-errors'
import { z } from 'zod'
import {
  bookAppointment,
  cancelAppointment,
  checkIn,
  createAppointmentDto,
  getAppointment,
} from '../../appointments/index.ts'
import { addBillItem } from '../../bills/index.ts'
import { describeBill, describeBooking } from './describe.ts'

const messageNote =
  'No message was sent to the patient. Wambui can write one by opening the booking.'

export const bookAppointmentTool = defineTool({
  name: 'book_appointment',
  description:
    'Book one appointment. Use it right away, without asking, when the user asked for a booking and the patient, service, practitioner, day and time are all clear. Otherwise ask, or offer free times first.',
  working: 'Booking the appointment',
  input: z.object({
    patientId: z.int().positive(),
    serviceId: z.int().positive(),
    practitionerId: z.int().positive(),
    date: z.iso.date().describe('YYYY-MM-DD'),
    time: z.iso.time({ precision: -1 }).describe('HH:MM'),
    onlyWithPractitioner: z
      .boolean()
      .optional()
      .describe('True only when the patient wants nobody but this practitioner'),
  }),
  onceFor: ({ patientId }) => `patient ${patientId}`,
  closesCards: true,
  run: async ({ date, time, ...booking }, { userId }) => {
    const startsAt = clinicInstant(date, time).toISOString()
    const data = createAppointmentDto.parse({ ...booking, startsAt })
    return { booked: describeBooking(await bookAppointment(userId, data)), note: messageNote }
  },
})

export const cancelAppointmentTool = defineTool({
  name: 'cancel_appointment',
  description:
    'Cancel one booking. Use it as soon as you know which booking: the first time it only gives you the details to ask about, and cancels nothing. Not for the bookings of several patients.',
  working: 'Opening the booking',
  input: z.object({ bookingId: z.int().positive() }),
  onceFor: () => 'anyone',
  describeFirst: async ({ bookingId }) => {
    const booking = await getAppointment(bookingId)
    if (booking.status !== 'booked')
      throw createError(409, 'This booking can no longer be cancelled')
    return describeBooking(booking)
  },
  run: async ({ bookingId }, { userId }) => ({
    cancelled: describeBooking(await cancelAppointment(userId, bookingId)),
    note: messageNote,
  }),
})

export const checkInTool = defineTool({
  name: 'check_in',
  description: 'Check in a patient who has arrived for a booking of today.',
  working: 'Checking in',
  input: z.object({ bookingId: z.int().positive() }),
  run: async ({ bookingId }, { userId }) => ({
    checkedIn: describeBooking(await checkIn(userId, bookingId)),
  }),
})

export const addBillItemTool = defineTool({
  name: 'add_bill_item',
  description: 'Add one service to a bill that is not paid yet.',
  working: 'Adding to the bill',
  input: z.object({ billId: z.int().positive(), serviceId: z.int().positive() }),
  run: async ({ billId, serviceId }, { userId }) => ({
    bill: describeBill(await addBillItem(userId, billId, serviceId)),
  }),
})
