import { addDays, clinicDay } from '../../../shared/clinic-time.ts'
import { listAppointments, type AppointmentDto } from '../../appointments/index.ts'
import { listPayments } from '../../bills/index.ts'
import { listPractitioners } from '../../practitioners/index.ts'
import type { GetOverviewDto } from '../dtos/get-overview.dto.ts'
import type { MissedBookingDto, NumbersDto, OverviewDto } from '../dtos/overview.dto.ts'

const dateOf = ({ startsAt }: AppointmentDto) => clinicDay(new Date(startsAt)).date

function waitedMinutes({ checkedInAt, calledInAt }: AppointmentDto) {
  return (new Date(calledInAt!).getTime() - new Date(checkedInAt!).getTime()) / (60 * 1000)
}

function summarize(visits: AppointmentDto[], payments: { amount: number }[]): NumbersDto {
  const seen = visits.filter(({ calledInAt }) => calledInAt)
  const totalWait = seen.reduce((sum, visit) => sum + waitedMinutes(visit), 0)

  return {
    patientsSeen: seen.length,
    averageWaitMinutes: seen.length > 0 ? Math.round(totalWait / seen.length) : null,
    missed: visits.filter(({ status }) => status === 'missed').length,
    collected: payments.reduce((sum, { amount }) => sum + amount, 0),
  }
}

function findMissed(visits: AppointmentDto[], laterVisits: AppointmentDto[]): MissedBookingDto[] {
  const hasNewBooking = (missed: AppointmentDto) =>
    laterVisits.some(
      ({ patient, startsAt, status }) =>
        patient.id === missed.patient.id &&
        startsAt > missed.startsAt &&
        status !== 'cancelled' &&
        status !== 'missed',
    )

  return visits
    .filter((visit) => visit.status === 'missed' && !hasNewBooking(visit))
    .map(({ id, startsAt, patient, practitioner, service }) => ({
      appointmentId: id,
      startsAt,
      patient,
      practitioner,
      service,
    }))
}

export async function getOverview({ from, to }: GetOverviewDto): Promise<OverviewDto> {
  const practitioners = await listPractitioners()
  const payments = await listPayments(from, to)
  const visitsFromStart = await listAppointments({ from })
  const visits = visitsFromStart.filter((visit) => dateOf(visit) <= to)

  const days = []
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const numbers = summarize(
      visits.filter((visit) => dateOf(visit) === date),
      payments.filter((payment) => payment.date === date),
    )
    days.push({ date, ...numbers })
  }

  return {
    days,
    practitioners: practitioners.map(({ id, name }) => ({
      id,
      name,
      ...summarize(
        visits.filter(({ practitioner }) => practitioner.id === id),
        payments.filter(({ practitionerId }) => practitionerId === id),
      ),
    })),
    missedWithoutNewBooking: findMissed(visits, visitsFromStart),
  }
}
