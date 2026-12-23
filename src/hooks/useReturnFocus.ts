import { useState } from 'react'

/**
 * Puts the keyboard focus back where it was when a dialog closes. Radix does this only for dialogs opened by its own
 * trigger, and ours are opened from page state. Call it in a component that is mounted while the dialog is open.
 */
export function useReturnFocus() {
  const [openedFrom] = useState(() => document.activeElement)

  return (event: Event) => {
    event.preventDefault()
    // The button may be gone, for example because its row was removed, or still be disabled.
    const usable = openedFrom?.isConnected && openedFrom !== document.body && !openedFrom.matches(':disabled')
    const target = usable ? openedFrom : (openDialog() ?? document.getElementById('main'))
    if (target instanceof HTMLElement) {
      target.focus()
    }
  }
}

/** The topmost dialog that stays open, when one on top of it closes */
function openDialog() {
  return [...document.querySelectorAll('[role=dialog][data-state=open]')].at(-1)
}
