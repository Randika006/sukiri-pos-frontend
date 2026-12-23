import { useState } from 'react'

/**
 * Puts the keyboard focus back where it was when a dialog closes. Radix does this only for dialogs opened by its own
 * trigger, and ours are opened from page state. Call it in a component that is mounted while the dialog is open.
 */
export function useReturnFocus() {
  const [openedFrom] = useState(() => document.activeElement)

  return (event: Event) => {
    event.preventDefault()
    // The button may be gone, for example because its row was removed.
    const target = openedFrom?.isConnected ? openedFrom : document.getElementById('main')
    if (target instanceof HTMLElement) {
      target.focus()
    }
  }
}
