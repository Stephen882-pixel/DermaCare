import { useParams } from 'react-router'
import { CoursePlanDetails } from './course-plan-details.tsx'

export function CoursePlanPage() {
  return <CoursePlanDetails id={useParams().id!} heading="h1" hasPageTitle />
}
