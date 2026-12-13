import type { ChangeArea } from '@dermacare/shared'
import { EventEmitter } from 'node:events'
import type { ActivityAction } from '../models/activity.model.ts'

const changes = new EventEmitter<{ change: [area: ChangeArea] }>().setMaxListeners(0)

export function announceChange(action: ActivityAction) {
  const [area] = action.split('.') as [ChangeArea]
  changes.emit('change', area)
}

export function onChange(listener: (area: ChangeArea) => void) {
  changes.on('change', listener)
  return () => {
    changes.off('change', listener)
  }
}
