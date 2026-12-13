import { A2uiSurface, createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react'
import { Catalog, MessageProcessor, STRICT_VALIDATION } from '@a2ui/web_core'
import { clinicCatalog, clinicComponents, type AgentToRendererMessage } from '@dermacare/catalog'
import { useMemo } from 'react'
import { CoursePlanDetails } from '../courses/course-plan-details.tsx'
import { PlanDetails } from '../plans/index.ts'

const views: Record<keyof typeof clinicComponents, ReactCatalogComponent> = {
  ChangePlan: createComponentImplementation(clinicComponents.ChangePlan, ({ props }) => (
    <PlanDetails id={String(props.planId)} heading="h3" />
  )),
  CoursePlan: createComponentImplementation(clinicComponents.CoursePlan, ({ props }) => (
    <CoursePlanDetails id={String(props.coursePlanId)} heading="h3" />
  )),
}

const catalog = new Catalog(clinicCatalog.id, '1.0', Object.values(views))

function createSurfaces(messages: AgentToRendererMessage[]) {
  const processor = new MessageProcessor([catalog], undefined, {
    validationConfig: STRICT_VALIDATION,
    reportErrorsOnly: true,
    errorHandler: ({ error }) => console.error(error.message),
  })
  processor.processMessages(messages)
  return [...processor.getSurfaces().values()]
}

export default function A2uiSurfaces({ messages }: { messages: AgentToRendererMessage[] }) {
  const surfaces = useMemo(() => createSurfaces(messages), [messages])

  return surfaces.map((surface) => <A2uiSurface key={surface.id} surface={surface} />)
}
