import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { useOpenShift } from '@/hooks/useShifts'
import { openShiftSchema } from '@/validation/shift'

export function OpenShiftDialog({ onOpened, onClose }: { onOpened: () => void; onClose: () => void }) {
  const openShift = useOpenShift()
  return (
    <AppDialog
      title="Open a shift"
      description="Count the cash that is in the drawer now. It is the change you start with."
      onClose={onClose}
    >
      <DialogForm
        initialValues={{ openingFloat: '' }}
        validationSchema={openShiftSchema}
        submitLabel="Open shift"
        pendingLabel="Opening…"
        onCancel={onClose}
        onSubmit={async ({ openingFloat }) => {
          await openShift.mutateAsync(openingFloat.trim())
          onOpened()
        }}
      >
        <FormField name="openingFloat" label="Opening float" prefix="Rs." inputMode="decimal" autoComplete="off" />
      </DialogForm>
    </AppDialog>
  )
}
