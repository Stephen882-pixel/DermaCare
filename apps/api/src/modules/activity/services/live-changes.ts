import { EventEmitter } from 'node:events'
import type { ActivityAction } from '../models/activity.model.ts'

const changes = new EventEmitter<{ change: [area: string] }>().setMaxListeners(0)

export function announceChange(action: ActivityAction) {
  const [area] = action.split('.')
  changes.emit('change', area)
}

export function onChange(listener: (area: string) => void) {
  changes.on('change', listener)
  return () => {
    changes.off('change', listener)
  }
}
