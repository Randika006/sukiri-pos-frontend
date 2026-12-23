import { useRef } from 'react'
import { ApiError, toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import type { OrderLine } from '@/types/order'
import { orderLineSchema } from '@/validation/order'

const CHANGED = 'Another till changed this item just now. Saving again replaces that change.'

type LineDialogProps = {
  line: OrderLine
  onSave: (changes: { quantity: number; notes: string }, before: OrderLine) => Promise<unknown>
  onClose: () => void
}

export function LineDialog({ line, onSave, onClose }: LineDialogProps) {
  /** What the change is based on. After a refusal the cashier has been told, so then it is the line as it is now. */
  const before = useRef<OrderLine | null>(line)
  return (
    <AppDialog title={line.itemName} description="The note is printed on the kitchen ticket." onClose={onClose}>
      <DialogForm
        initialValues={{ quantity: String(line.quantity), notes: line.notes ?? '' }}
        validationSchema={orderLineSchema}
        submitLabel="Save"
        onCancel={onClose}
        onSubmit={async ({ quantity, notes }) => {
          try {
            await onSave({ quantity: Number(quantity), notes: notes.trim() }, before.current ?? line)
          } catch (error) {
            if (toApiError(error).code === 'STALE_DATA') {
              before.current = null
              throw new ApiError('STALE_DATA', CHANGED)
            }
            throw error
          }
          onClose()
        }}
      >
        <FormField name="notes" label="Note for the kitchen" placeholder="Such as: less spicy" autoComplete="off" />
        <FormField name="quantity" label="Quantity" inputMode="numeric" autoComplete="off" />
      </DialogForm>
    </AppDialog>
  )
}
