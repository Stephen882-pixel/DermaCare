import type { Catalog, ComponentApi } from '@a2ui/web_core'
import type { Tool } from './tools/tool.ts'

// Everything the assistant has to know about the app it works in.
export type Connector = {
  tools: Tool[]
  writeInstructions: () => Promise<string>
  cards: {
    catalog: Catalog<ComponentApi>
    // Only the newest of these cards is open, and only until it was used.
    usedOnce: string[]
    // A card may only show an id that a tool returned. When a card is missing, its page is linked.
    ids: Record<string, { page?: string }>
  }
}
