import type { Catalog, ComponentApi } from '@a2ui/web_core'
import type { Action } from './define-action.ts'
import type { CardData } from './define-card-data.ts'
import type { Tool } from './define-tool.ts'

// Everything the assistant has to know about the app it works in.
export type Connector = {
  tools: Tool[]
  // For example to note in a log that the assistant did this.
  aroundTools?: <Result>(work: () => Promise<Result>) => Promise<Result>
  writeInstructions: () => Promise<string>
  cards: {
    catalog: Catalog<ComponentApi>
    // Only the newest of these cards is open, and only until it was used.
    usedOnce: string[]
    // A card may only show an id that a tool returned. When a card is missing, its page is linked.
    ids: Record<string, { page?: string }>
    // What the model may read from an open card, by the name of the data.
    data: Record<string, CardData>
  }
  // What a click on a card means, by the name of the action.
  actions: Record<string, Action>
}
