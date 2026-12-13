import { A2uiGenerator, CatalogConfig } from '@a2ui/agent'
import { clinicCatalog } from '@dermacare/catalog'

const generator = new A2uiGenerator([new CatalogConfig(clinicCatalog)])
const processor = generator.createProcessor({ '1.0': { supportedCatalogIds: [clinicCatalog.id] } })

export const cardInstructions = processor.promptSnippet

export const openCardStream = () => processor.openStream({ afterRejectedBlock: 'continue' })
