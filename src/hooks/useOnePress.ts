import { useState } from 'react'

const PAUSE = 1500

/** For printing: a double click prints once. The button stays off for a moment after it is done, which can be very fast. */
export function useOnePress() {
  const [busy, setBusy] = useState(false)

  async function once(action: () => Promise<void>) {
    setBusy(true)
    await action()
    setTimeout(() => setBusy(false), PAUSE)
  }

  return { busy, once }
}
