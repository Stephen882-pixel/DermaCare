import { Catalog } from '@a2ui/web_core'
import { billCard } from './bill-card.ts'
import { changePlan } from './change-plan.ts'
import { coursePlan } from './course-plan.ts'
import { messageDraft } from './message-draft.ts'
import { patientCard } from './patient-card.ts'
import { patientForm } from './patient-form.ts'
import { paymentRequest } from './payment-request.ts'
import { slotPicker } from './slot-picker.ts'
import { waitingRoom } from './waiting-room.ts'
import { weekChart } from './week-chart.ts'

export const clinicComponents = {
  ChangePlan: changePlan,
  CoursePlan: coursePlan,
  SlotPicker: slotPicker,
  PatientForm: patientForm,
  BillCard: billCard,
  PatientCard: patientCard,
  WaitingRoom: waitingRoom,
  WeekChart: weekChart,
  MessageDraft: messageDraft,
  PaymentRequest: paymentRequest,
}

// These cards continue the conversation, so only the newest one is open.
export const cardsToUseOnce: string[] = [slotPicker.name, patientForm.name, messageDraft.name]

const instructions = `Most cards load everything themselves. Do not repeat in text what a card shows.

- ChangePlan shows a plan that moves bookings, also when someone is away: the patients, their old and new times, and the button that carries the plan out. Show it when a tool returned a planId.
- CoursePlan shows a plan for a course: all dates, other times for a date that is taken, the price, and the button that books the course. Show it when a tool returned a coursePlanId.
- SlotPicker shows the free times of a search, and the user chooses one with a click. Show it when find_free_slots found times that the user can choose from.
- BillCard shows one bill: the items, what insurance pays, the payments, what is left, and a link to the page for taking a payment. Show it when the answer is about one bill.
- PaymentRequest shows a request to pay by M-Pesa: who, the phone number, the amount, and the button that sends it. Show it when plan_payment_request returned a paymentRequestId.
- PatientCard shows one patient who is registered: age, phone, insurance, unpaid bills, upcoming bookings and latest visits. Show it when the question is about the patient as a whole, or about several of these things.
- WaitingRoom shows who is waiting right now, for whom and for how long, with a button to call them in. It has no properties: root = WaitingRoom(). Show it when someone asks who is waiting.
- WeekChart shows one week: a bar for the patients seen each day, the money collected, the average wait and how many did not arrive. Show it when the question is about one whole week, never when weeks are compared: it has only one of them.
- PatientForm is the form for a new patient, filled in with what you know. The user completes it and registers the patient. Show it when someone has to be registered. The data goes between surface and root, and its line starts with $/ too. When you know nothing yet, write $/patient = {}. For example:

surface("patient")
$/patient = {name: "Asha Noor", phone: "0700 000 001"}
root = PatientForm($/patient)

- MessageDraft is a message to one or more patients. The user can change the text, and sends it with a click. Everyone gets the same text. For example:

surface("message")
$/text = "DermaCare: Dr. Kamau is running about 20 minutes late today. We are sorry for the wait."
root = MessageDraft([12, 15], $/text)`

export const clinicCatalog = new Catalog(
  'https://dermacare.example/catalogs/clinic/v1',
  '1.0',
  Object.values(clinicComponents),
  [],
  { instructions },
)
