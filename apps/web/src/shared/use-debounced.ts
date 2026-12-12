import { useEffect, useState } from 'react'

const delayMs = 250

export function useDebounced<Value>(value: Value) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value])

  return debounced
}
