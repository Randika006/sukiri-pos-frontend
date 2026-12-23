import { toast } from 'sonner'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { ShiftNeeded } from '@/components/order/ShiftNeeded'
import { isReady } from '@/lib/shift'
import { useApproval } from '@/hooks/useApproval'
import { useVoidOrder } from '@/hooks/useBills'
import { useCurrentShift } from '@/hooks/useShifts'
import { useSafeRepeat } from '@/hooks/useSafeRepeat'
import { formatMoney } from '@/lib/money'
import { formatOrderNumber } from '@/lib/order'
import type { Payment } from '@/types/bill'
import { cancelSchema } from '@/validation/order'

type VoidDialogProps = { orderId: number; payment: Payment; onClose: () => void }

export function VoidDialog({ orderId, payment, onClose }: VoidDialogProps) {
  const voidOrder = useVoidOrder(orderId)
  // Said before the admin is asked to approve something that cannot work
  const shift = useCurrentShift()
  const { once, unsure } = useSafeRepeat()
  const { withApproval, approvalDialog } = useApproval()
  const number = formatOrderNumber(orderId)
  const amount = formatMoney(payment.amount)
  const giveBack =
    payment.method === 'CASH'
      ? `You give back ${amount} in cash from your drawer.`
      : `You refund ${amount} on the card terminal.`

  return (
    <>
      <AppDialog
        title={`Void order ${number}?`}
        description={`${giveBack} The order leaves today’s sales. The stock is not put back. This cannot be undone.`}
        onClose={onClose}
      >
        {shift.data !== undefined && !isReady(shift.data) ? (
          <ShiftNeeded shift={shift.data} purpose="void an order" onClose={onClose} />
        ) : (
          <DialogForm
            initialValues={{ reason: '' }}
            validationSchema={cancelSchema}
            submitLabel={unsure ? 'Try again' : 'Void the order'}
            pendingLabel="Voiding…"
            cancelLabel="Keep order"
            destructive
            locked={unsure}
            onCancel={onClose}
            onSubmit={async ({ reason }) => {
              await once((requestKey) =>
                withApproval((approval) => voidOrder.mutateAsync({ requestKey, reason: reason.trim(), approval })),
              )
              toast.success(`Order ${number} was voided. ${giveBack}`)
              onClose()
            }}
          >
            <FormField name="reason" label="Reason" placeholder="Such as: wrong order entered" autoComplete="off" />
          </DialogForm>
        )}
      </AppDialog>
      {approvalDialog}
    </>
  )
}
