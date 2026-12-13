export type ChatStreamDto =
  | { type: 'text'; text: string }
  | { type: 'working'; text: string }
  | { type: 'done' }
  | { type: 'error'; error: string }
