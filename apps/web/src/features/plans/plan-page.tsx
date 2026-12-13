import { useParams } from 'react-router'
import { PlanDetails } from './plan-details.tsx'

export function PlanPage() {
  return <PlanDetails id={useParams().id!} heading="h1" hasPageTitle />
}
