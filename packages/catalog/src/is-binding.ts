export const isBinding = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && '@path' in value
