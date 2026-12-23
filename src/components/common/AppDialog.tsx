import { useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DialogBusyContext } from '@/context/dialog-busy'

type AppDialogProps = {
  title: string
  description: string
  onClose: () => void
  className?: string
  /** For a save outside a `DialogForm`, which reports its own */
  busy?: boolean
  children: ReactNode
}

/**
 * An open dialog. A tap outside does not close it, so typed details are not lost by accident. While something is being
 * saved it stays open, so that a failure is always seen.
 */
export function AppDialog({ title, description, onClose, className, busy = false, children }: AppDialogProps) {
  const [saving, setSaving] = useState(false)
  const locked = busy || saving
  return (
    <Dialog open onOpenChange={(open) => !open && !locked && onClose()}>
      <DialogContent
        className={className}
        showCloseButton={!locked}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogBusyContext value={setSaving}>{children}</DialogBusyContext>
      </DialogContent>
    </Dialog>
  )
}
