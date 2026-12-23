import { useEffect, useState } from 'react'

/** The value once it has stopped changing, so that typing does not send a request for each letter */
export function useDebouncedValue<T>(value: T, milliseconds = 300): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds)
    return () => clearTimeout(timer)
  }, [value, milliseconds])
  return settled
}
