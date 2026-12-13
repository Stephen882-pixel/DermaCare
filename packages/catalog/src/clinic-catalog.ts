import { Catalog } from '@a2ui/web_core'
import { changePlan } from './change-plan.ts'

export const clinicComponents = { ChangePlan: changePlan }

const instructions = `ChangePlan shows a plan for someone who is away. It loads everything from the id: the patients, their old and new times, and the button that carries the plan out. Show it when a tool returned a planId, and do not repeat in text what it shows.`

export const clinicCatalog = new Catalog(
  'https://dermacare.example/catalogs/clinic/v1',
  '1.0',
  Object.values(clinicComponents),
  [],
  { instructions },
)
