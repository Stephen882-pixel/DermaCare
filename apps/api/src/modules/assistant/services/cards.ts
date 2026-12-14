import { A2uiGenerator, CatalogConfig, ExpressFormatFactory, type StreamPart } from '@a2ui/agent'
import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { Connector } from '../connector.ts'
import { createIdFinder } from './card-ids.ts'
import { findMissingData, findPaths } from './find-missing-data.ts'

// With sendDataModel, the website sends what is in a form along with the next question.
function shareData(message: AgentToRendererMessage): AgentToRendererMessage {
  if (!('createSurface' in message) || findPaths(message).length === 0) return message
  return { ...message, createSurface: { ...message.createSurface, sendDataModel: true } }
}

type Piece = { text: string; a2ui: AgentToRendererMessage[]; problem?: string }

export function createCards({ catalog, ids }: Connector['cards']) {
  const generator = new A2uiGenerator(
    [new CatalogConfig(catalog)],
    undefined,
    new ExpressFormatFactory({ allowedMessages: ['createSurface'] }),
  )
  const processor = generator.createProcessor({ '1.0': { supportedCatalogIds: [catalog.id] } })
  const idFinder = createIdFinder(ids)

  function createReader(knownIds: string[]) {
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

      const unknownId = idFinder.findInCards(held).find((id) => !knownIds.includes(id))
      const missingData = findMissingData(held)
      if (unknownId) piece.problem = `No tool returned ${unknownId} in this conversation.`
      else if (missingData) {
        piece.problem = `There is no data in $${missingData}. Write a line that starts with $${missingData} = before root.`
      } else piece.a2ui = held.map(shareData)
      held = []
      return piece
    }

    return {
      read: (written: string) => sort(stream.feed(written)),
      end: () => sort(stream.close()),
    }
  }

  return { ...idFinder, instructions: processor.promptSnippet, createReader }
}
