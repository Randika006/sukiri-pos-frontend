import { createContext, useContext, useEffect } from 'react'

export const DialogBusyContext = createContext<(busy: boolean) => void>(() => {})

/** Keeps the dialog around it open while `busy`, so that a failed save is always seen. */
export function useDialogBusy(busy: boolean) {
  const setBusy = useContext(DialogBusyContext)
  useEffect(() => {
    setBusy(busy)
    return () => setBusy(false)
  }, [busy, setBusy])
}
