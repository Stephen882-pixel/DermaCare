import { A2uiSurface, createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react'
import { Catalog, MessageProcessor, STRICT_VALIDATION } from '@a2ui/web_core'
import {
  clinicCatalog,
  clinicComponents,
  type ActionPayload,
  type AgentToRendererMessage,
} from '@dermacare/catalog'
import { describeSlot } from '@dermacare/shared'
import { createContext, useContext, useEffect, useMemo } from 'react'
import { Card } from '../../shared/ui/card.tsx'
import { FreeTimes } from '../appointments/free-times.tsx'
import { CoursePlanDetails } from '../courses/course-plan-details.tsx'
import { PatientForm } from '../patients/patient-form.tsx'
import { readKnownPatient } from '../patients/read-known-patient.ts'
import { PlanDetails } from '../plans/index.ts'

const CanActContext = createContext(false)

const views: Record<keyof typeof clinicComponents, ReactCatalogComponent> = {
  ChangePlan: createComponentImplementation(clinicComponents.ChangePlan, ({ props }) => (
    <PlanDetails id={String(props.planId)} heading="h3" />
  )),
  CoursePlan: createComponentImplementation(clinicComponents.CoursePlan, ({ props }) => (
    <CoursePlanDetails id={String(props.coursePlanId)} heading="h3" />
  )),
  SlotPicker: createComponentImplementation(clinicComponents.SlotPicker, ({ props, context }) => {
    const { searchId } = props
    if (!useContext(CanActContext)) return <p>Ask again to see the times that are free now.</p>

    return (
      <FreeTimes
        searchId={searchId}
        onChoose={(slot) =>
          context.dispatchAction({
            event: {
              name: 'choose_time',
              userMessage: describeSlot(slot),
              context: {
                searchId,
                practitionerId: slot.practitioner.id,
                startsAt: slot.startsAt,
              },
            },
          })
        }
      />
    )
  }),
  PatientForm: createComponentImplementation(clinicComponents.PatientForm, ({ props, context }) => {
    if (!useContext(CanActContext)) return <p>This form is closed. Ask again for a new one.</p>

    return (
      <Card aria-label="New patient">
        <PatientForm
          known={readKnownPatient(props.patient)}
          onSaved={({ id, name }) =>
            context.dispatchAction({
              event: {
                name: 'patient_registered',
                userMessage: `Registered ${name}`,
                context: { patientId: id },
              },
            })
          }
        />
      </Card>
    )
  }),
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

export type SurfacesProps = {
  messages: AgentToRendererMessage[]
  onAction?: (action: ActionPayload) => void
}

export default function A2uiSurfaces({ messages, onAction }: SurfacesProps) {
  const surfaces = useMemo(() => createSurfaces(messages), [messages])

  useEffect(() => {
    if (!onAction) return
    const subscriptions = surfaces.map((surface) => surface.onAction.subscribe(onAction))
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe())
  }, [surfaces, onAction])

  return (
    <CanActContext value={Boolean(onAction)}>
      {surfaces.map((surface) => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
    </CanActContext>
  )
}
