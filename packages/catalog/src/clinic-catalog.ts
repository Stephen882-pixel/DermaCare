import { Catalog } from '@a2ui/web_core'
import { changePlan } from './change-plan.ts'
import { coursePlan } from './course-plan.ts'
import { slotPicker } from './slot-picker.ts'

export const clinicComponents = {
  ChangePlan: changePlan,
  CoursePlan: coursePlan,
  SlotPicker: slotPicker,
}

const instructions = `Each card loads everything from its id, so do not repeat in text what it shows.

- ChangePlan shows a plan for someone who is away: the patients, their old and new times, and the button that carries the plan out. Show it when a tool returned a planId.
- CoursePlan shows a plan for a course: all dates, other times for a date that is taken, the price, and the button that books the course. Show it when a tool returned a coursePlanId.
- SlotPicker shows the free times of a search, and the user chooses one with a click. Show it when find_free_slots found times that the user can choose from.`

export const clinicCatalog = new Catalog(
  'https://dermacare.example/catalogs/clinic/v1',
  '1.0',
  Object.values(clinicComponents),
  [],
  { instructions },
)
