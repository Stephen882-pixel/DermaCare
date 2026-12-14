import type { Tool } from './tools/tool.ts'

// Everything the assistant has to know about the app it works in.
export type Connector = {
  tools: Tool[]
  writeInstructions: () => Promise<string>
}
