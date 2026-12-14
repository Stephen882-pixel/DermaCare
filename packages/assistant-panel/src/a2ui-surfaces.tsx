import { A2uiSurface, type ReactCatalogComponent } from '@a2ui/react'
import { MessageProcessor, STRICT_VALIDATION, type Catalog } from '@a2ui/web_core'
import type { ActionPayload, AgentToRendererMessage } from '@a2ui/web_core/v1_0'
import { useEffect, useMemo, type RefObject } from 'react'
import { CardStateContext, type CardState } from './usable-card.tsx'

export type CardCatalog = Catalog<ReactCatalogComponent>

function createProcessor(catalog: CardCatalog, messages: AgentToRendererMessage[]) {
  const processor = new MessageProcessor([catalog], undefined, {
    validationConfig: STRICT_VALIDATION,
    reportErrorsOnly: true,
    errorHandler: ({ error }) => console.error(error.message),
  })
  processor.processMessages(messages)
  return processor
}

export type OpenCard = Pick<MessageProcessor<ReactCatalogComponent>, 'getRendererDataModel'>

export type SurfacesProps = {
  messages: AgentToRendererMessage[]
  state: CardState
  onAction: (action: ActionPayload) => void
  openCardRef: RefObject<OpenCard | null>
}

type A2uiSurfacesProps = SurfacesProps & { catalog: CardCatalog }

export function A2uiSurfaces({
  catalog,
  messages,
  state,
  onAction,
  openCardRef,
}: A2uiSurfacesProps) {
  const processor = useMemo(() => createProcessor(catalog, messages), [catalog, messages])
  const surfaces = useMemo(() => [...processor.getSurfaces().values()], [processor])

  useEffect(() => {
    const subscriptions = surfaces.map((surface) => surface.onAction.subscribe(onAction))
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe())
  }, [surfaces, onAction])

  useEffect(() => {
    if (state !== 'open') return
    openCardRef.current = processor
    return () => {
      openCardRef.current = null
    }
  }, [processor, state, openCardRef])

  return (
    <CardStateContext value={state}>
      {surfaces.map((surface) => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
    </CardStateContext>
  )
}
