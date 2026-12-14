import { defineTool } from '@dermacare/assistant'
import { formatPhone, type FamilyMemberDto } from '@dermacare/shared'
import { z } from 'zod'
import { listAppointments } from '../../appointments/index.ts'
import { listBills, listUnbilledVisits } from '../../bills/index.ts'
import { getPatient, searchPatients } from '../../patients/index.ts'
import { describeBill, describeBooking } from './describe.ts'

const maxPatients = 10
const maxBookings = 20
const payerNames = { self: 'no insurance', sha: 'SHA', private: 'private insurance' }

function findReason(search: string, name: string, family: FamilyMemberDto[]) {
  const isIn = (text: string) => text.toLowerCase().includes(search.trim().toLowerCase())
  if (isIn(name)) return 'own name'
  return family.some((member) => isIn(member.name)) ? 'name of a family member' : 'phone number'
}

export const findPatient = defineTool({
  name: 'find_patient',
  description:
    'Find patients by name, phone number or the name of a family member. Use this first to get a patientId. "foundBy" says whether the name is their own or that of a family member.',
  working: 'Looking for the patient',
  input: z.object({
    search: z.string().min(1).describe('A name or part of it, or a phone number'),
  }),
  run: async ({ search }) => {
    const patients = await searchPatients(search)
    return {
      found: patients.length,
      patients: patients.slice(0, maxPatients).map(({ id, name, phone, family }) => ({
        patientId: id,
        name,
        foundBy: findReason(search, name, family),
        phone: formatPhone(phone),
        family: family.map((member) => `${member.relationship}: ${member.name}`),
      })),
    }
  },
})

export const getPatientDetails = defineTool({
  name: 'get_patient',
  description:
    'Get one patient: how they pay, family, latest and upcoming bookings, unpaid bills, and finished visits that are not billed yet.',
  working: 'Opening the patient',
  input: z.object({
    patientId: z.int().positive(),
    includeNotes: z
      .boolean()
      .optional()
      .describe('Only true when the user asks for the front desk notes'),
  }),
  run: async ({ patientId, includeNotes }) => {
    const patient = await getPatient(patientId)
    const bookings = await listAppointments({ patientId })
    const unpaidBills = await listBills({ patientId, unpaid: true })
    const unbilled = await listUnbilledVisits()

    return {
      patientId,
      name: patient.name,
      phone: formatPhone(patient.phone),
      paysWith: payerNames[patient.payer],
      family: patient.family.map(
        ({ id, name, relationship }) => `${relationship}: ${name} (patientId ${id})`,
      ),
      bookings: bookings.slice(-maxBookings).map(describeBooking),
      unpaidBills: unpaidBills.map(describeBill),
      visitsNotBilledYet: unbilled
        .filter((visit) => visit.patient.id === patientId)
        .map(describeBooking),
      ...(includeNotes && { frontDeskNotes: patient.notes || 'none' }),
    }
  },
})
