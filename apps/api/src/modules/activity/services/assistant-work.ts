import { AsyncLocalStorage } from 'node:async_hooks'

const assistantWork = new AsyncLocalStorage<true>()

export function runAsAssistant<Result>(work: () => Result) {
  return assistantWork.run(true, work)
}

export function isAssistantWorking() {
  return assistantWork.getStore() === true
}
