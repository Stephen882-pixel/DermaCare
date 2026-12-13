import { A2uiGenerator, CatalogConfig, ExpressFormatFactory, type StreamPart } from '@a2ui/agent'
import { clinicCatalog, type AgentToRendererMessage } from '@dermacare/catalog'
import { findPathsInCards } from './plan-paths.ts'

const generator = new A2uiGenerator(
  [new CatalogConfig(clinicCatalog)],
  undefined,
  new ExpressFormatFactory({ allowedMessages: ['createSurface'] }),
)
const processor = generator.createProcessor({ '1.0': { supportedCatalogIds: [clinicCatalog.id] } })

export const cardInstructions = processor.promptSnippet

type Piece = { text: string; a2ui: AgentToRendererMessage[]; problem?: string }

export function createCardReader(knownPaths: string[]) {
  const stream = processor.openStream({ afterRejectedBlock: 'continue' })
  let held: AgentToRendererMessage[] = []

  function sort(parts: StreamPart[]): Piece {
    const piece: Piece = { text: '', a2ui: [] }
    for (const part of parts) {
      if (part.type === 'text') piece.text += part.text
      if (part.type === 'a2ui') held.push(...part.a2ui)
      if (part.type === 'error') {
        held = []
        piece.problem = part.error.message
      }
    }
    if (stream.isInBlock) return piece

    const unknownPath = findPathsInCards(held).find((path) => !knownPaths.includes(path))
    if (unknownPath) piece.problem = `No tool returned ${unknownPath} in this conversation.`
    else piece.a2ui = held
    held = []
    return piece
  }

  return {
    read: (written: string) => sort(stream.feed(written)),
    end: () => sort(stream.close()),
  }
}
