export type ChatStreamDto =
  { type: 'text'; text: string } | { type: 'done' } | { type: 'error'; error: string }
