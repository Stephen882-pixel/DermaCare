import {
  clinicDay,
  formatTime,
  formatWeekday,
  type AppointmentDto,
  type AppointmentStatus,
  type BillDto,
} from '@dermacare/shared'

const statusNames: Record<AppointmentStatus, string> = {
  booked: 'booked',
  waiting: 'waiting in the waiting room',
  with_doctor: 'in the room with the practitioner',
  to_pay: 'visit finished, still to pay',
  done: 'finished and paid',
  missed: 'did not arrive',
  cancelled: 'cancelled',
}

export function describeTime(startsAt: string) {
  const instant = new Date(startsAt)
  const { date } = clinicDay(instant)
  return `${formatWeekday(date)} ${date} ${formatTime(instant)}`
}

export function describeBooking(appointment: AppointmentDto) {
  const { id, patient, practitioner, service, startsAt, endsAt, status } = appointment
  return {
    bookingId: id,
    patient: `${patient.name} (patientId ${patient.id})`,
    with: practitioner.name,
    service: service.name,
    starts: describeTime(startsAt),
    ends: formatTime(new Date(endsAt)),
    status: statusNames[status],
    onlyWantsThisPractitioner: appointment.onlyWithPractitioner,
  }
}

export function describeBill({ id, patient, items, payments, ...bill }: BillDto) {
  return {
    billId: id,
    patient: `${patient.name} (patientId ${patient.id})`,
    visit: describeTime(bill.visit.startsAt),
    items: items.map(({ service, price }) => `${service.name}, KES ${price}`),
    totalKes: bill.total,
    insurancePaysKes: bill.insurancePays,
    paidKes: bill.paid,
    payments: payments.map(
      ({ method, amount, paidAt }) => `KES ${amount} by ${method} on ${describeTime(paidAt)}`,
    ),
    leftToPayKes: bill.left,
  }
}
