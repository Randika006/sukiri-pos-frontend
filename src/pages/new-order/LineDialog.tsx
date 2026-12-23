import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import type { OrderLine } from '@/types/order'
import { orderLineSchema } from '@/validation/order'

type LineDialogProps = {
  line: OrderLine
  onSave: (changes: { quantity: number; notes: string }) => Promise<unknown>
  onClose: () => void
}

export function LineDialog({ line, onSave, onClose }: LineDialogProps) {
  return (
    <AppDialog title={line.itemName} description="The note is printed on the kitchen ticket." onClose={onClose}>
      <DialogForm
        initialValues={{ quantity: String(line.quantity), notes: line.notes ?? '' }}
        validationSchema={orderLineSchema}
        submitLabel="Save"
        onCancel={onClose}
        onSubmit={async ({ quantity, notes }) => {
          await onSave({ quantity: Number(quantity), notes: notes.trim() })
          onClose()
        }}
      >
        <FormField name="notes" label="Note for the kitchen" placeholder="Such as: less spicy" autoComplete="off" />
        <FormField name="quantity" label="Quantity" inputMode="numeric" autoComplete="off" />
      </DialogForm>
    </AppDialog>
  )
}
