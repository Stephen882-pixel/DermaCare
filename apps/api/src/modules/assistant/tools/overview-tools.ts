import { defineTool } from '@dermacare/assistant'
import { addDays, findMonday, formatPhone, formatWeekday, type NumbersDto } from '@dermacare/shared'
import { z } from 'zod'
import { getOverview } from '../../overview/index.ts'
import { describeBooking } from './describe.ts'
import { isShortRange, period, shortRangeError } from './period.ts'

function describeNumbers({ patientsSeen, averageWaitMinutes, missed, collected }: NumbersDto) {
  return { patientsSeen, averageWaitMinutes, didNotArrive: missed, collectedKes: collected }
}

export const getNumbers = defineTool({
  name: 'get_overview',
  description:
    'Get the numbers of a period: patients seen, average wait, how many did not arrive and money collected, in total, per day and per practitioner. For a week, take Monday to Sunday, also when it is not over yet.',
  working: 'Adding up the numbers',
  input: z.object(period).refine(isShortRange, shortRangeError),
  run: async (input) => {
    const { total, days, practitioners, missedWithoutNewBooking } = await getOverview(input)
    const isWeek = input.from === findMonday(input.from) && input.to === addDays(input.from, 6)
    return {
      ...(isWeek && { week: input.from }),
      total: describeNumbers(total),
      didNotArriveAndNotBookedAgain: missedWithoutNewBooking.length,
      days: days.map(({ date, ...numbers }) => ({
        day: `${formatWeekday(date)} ${date}`,
        ...describeNumbers(numbers),
      })),
      practitioners: practitioners.map(({ name, ...numbers }) => ({
        name,
        ...describeNumbers(numbers),
      })),
    }
  },
})

export const listMissed = defineTool({
  name: 'list_missed',
  description:
    'List who did not arrive in a period and has no new booking yet. People who already booked again are left out, but counted.',
  working: 'Looking for missed bookings',
  input: z.object(period).refine(isShortRange, shortRangeError),
  run: async (days) => {
    const { total, missedWithoutNewBooking } = await getOverview(days)
    return {
      didNotArrive: total.missed,
      haveNewBooking: total.missed - missedWithoutNewBooking.length,
      withoutNewBooking: missedWithoutNewBooking.map((booking) => ({
        ...describeBooking(booking),
        phone: formatPhone(booking.patient.phone),
      })),
    }
  },
})
