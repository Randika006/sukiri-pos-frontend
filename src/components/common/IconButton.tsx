import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

type IconButtonProps = {
  icon: LucideIcon
  /** Read by screen readers, and shown when the mouse rests on the button */
  label: string
  disabled?: boolean
  onClick: () => void
}

export function IconButton({ icon: Icon, label, ...button }: IconButtonProps) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} {...button}>
      <Icon aria-hidden="true" />
    </Button>
  )
}
