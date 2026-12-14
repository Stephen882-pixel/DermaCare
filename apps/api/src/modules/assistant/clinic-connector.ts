import type { Connector } from './connector.ts'
import { writeInstructions } from './services/instructions.ts'
import { tools } from './tools/index.ts'

export const clinicConnector: Connector = { tools, writeInstructions }
