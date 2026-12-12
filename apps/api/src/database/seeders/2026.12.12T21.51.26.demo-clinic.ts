import { Appointment } from '../../modules/appointments/models/appointment.model.ts'
import { BillItem } from '../../modules/bills/models/bill-item.model.ts'
import { Bill } from '../../modules/bills/models/bill.model.ts'
import { Payment } from '../../modules/bills/models/payment.model.ts'
import { getInsuranceShare } from '../../modules/bills/services/insurance.ts'
import { Course } from '../../modules/courses/models/course.model.ts'
import { Patient } from '../../modules/patients/models/patient.model.ts'
import { Service } from '../../modules/practitioners/models/service.model.ts'
import { addMinutes } from '../../shared/clinic-time.ts'
import { planDemoBookings } from '../demo/bookings.ts'
import type { DemoBooking } from '../demo/diary.ts'
import { demoPatients } from '../demo/patients.ts'
import type { Migration } from '../migrator.ts'

const peel = 8

async function addBills(appointments: Appointment[], bookings: DemoBooking[]) {
  const patients = await Patient.findAll()
  const visits = bookings
    .map(({ service, payment }, index) => {
      const { id: appointmentId, patientId, endsAt: createdAt } = appointments[index]
      const { payer } = patients.find(({ id }) => id === patientId)!
      return { appointmentId, patientId, createdAt, payer, service, payment }
    })
    .filter(({ payment }) => payment !== undefined)

  const bills = await Bill.bulkCreate(
    visits.map(({ appointmentId, patientId, createdAt, payer }) => ({
      appointmentId,
      patientId,
      createdAt,
      payer,
    })),
  )
  await BillItem.bulkCreate(
    visits.map(({ service }, index) => ({
      billId: bills[index].id,
      serviceId: service.id,
      price: service.price,
    })),
  )
  await Payment.bulkCreate(
    visits.flatMap(({ service, payer, payment, createdAt }, index) => {
      if (payment === 'none') return []
      const insurancePays = service.isInsured ? getInsuranceShare(payer, service.price) : 0
      const amount = typeof payment === 'number' ? payment : service.price - insurancePays
      return { billId: bills[index].id, method: 'cash', amount, reference: null, createdAt }
    }),
  )
}

export const up: Migration = async () => {
  const daniel = await Patient.findOne({ where: { name: 'Daniel Maina' }, rejectOnEmpty: true })
  const [coursePatient, ...others] = await Patient.bulkCreate(demoPatients)
  const course = await Course.create({ patientId: coursePatient.id, serviceId: peel })

  const people = { daniel, coursePatient, others }
  const bookings = planDemoBookings(await Service.findAll(), people, course.id)

  const appointments = await Appointment.bulkCreate(
    bookings.map(({ service, ...booking }) => ({
      ...booking,
      serviceId: service.id,
      endsAt: addMinutes(booking.startsAt, service.durationMinutes),
    })),
  )
  await addBills(appointments, bookings)
}

export const down: Migration = async () => {
  throw new Error('Demo data cannot be removed step by step. Use npm run db:reset.')
}
