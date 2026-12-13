export function readDate(params: URLSearchParams, name: string) {
  const date = params.get(name) ?? ''
  const isValid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date))
  return isValid ? date : null
}
