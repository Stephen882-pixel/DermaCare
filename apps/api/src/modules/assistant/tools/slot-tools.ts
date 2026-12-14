import { defineTool } from '@dermacare/assistant'
import { clinicDay, formatTime, formatWeekday, type SlotDto } from '@dermacare/shared'
import { z } from 'zod'
import { findSlots, saveSlotSearch } from '../../appointments/index.ts'
import { isShortRange, period, shortRangeError } from './period.ts'

const maxGroups = 12
const time = z.iso.time({ precision: -1 }).optional()

function groupByDayAndPerson(slots: SlotDto[]) {
  const groups = Map.groupBy(slots, ({ startsAt, practitioner }) => {
    const { date } = clinicDay(new Date(startsAt))
    return `${formatWeekday(date)} ${date} with ${practitioner.name}`
  })
  return [...groups].map(([dayAndPerson, free]) => ({
    dayAndPerson,
    practitionerId: free[0].practitioner.id,
    startTimes: free.map(({ startsAt }) => formatTime(new Date(startsAt))),
  }))
}

export const findFreeSlots = defineTool({
  name: 'find_free_slots',
  description:
    'Find free times for a service, with everyone who does it or with one practitioner. Give the patientId when you know the patient, so times when they already have a booking are left out.',
  working: 'Looking for free times',
  input: z
    .object({
      ...period,
      serviceId: z.int().positive(),
      practitionerId: z.int().positive().optional(),
      patientId: z.int().positive().optional(),
      movedBookingId: z
        .int()
        .positive()
        .optional()
        .describe('When a booking is moved: its bookingId, so its own time counts as free'),
      isoWeekday: z
        .int()
        .min(1)
        .max(7)
        .optional()
        .describe('Only this day of the week: 1 is Monday, 6 is Saturday'),
      after: time.describe('Not before this time, as HH:MM'),
      before: time.describe('Finished before this time, as HH:MM'),
    })
    .refine(isShortRange, shortRangeError),
  run: async ({ movedBookingId, ...input }) => {
    const search = { ...input, ignoredAppointmentId: movedBookingId }
    const groups = groupByDayAndPerson(await findSlots(search))
    return {
      searchId: await saveSlotSearch(search),
      free: groups.slice(0, maxGroups),
      ...(groups.length > maxGroups && {
        note: 'There is more. Search a shorter period to see it.',
      }),
    }
  },
})
