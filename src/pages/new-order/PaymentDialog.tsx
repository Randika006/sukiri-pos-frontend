import { useFormikContext } from 'formik'
import type { NewPayment } from '@/api/bills'
import { ApiError, isAnswerLost, toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { ShiftNeeded } from '@/components/order/ShiftNeeded'
import { isReady } from '@/lib/shift'
import { Button } from '@/components/ui/button'
import { usePayOrder } from '@/hooks/useBills'
import { useSafeRepeat } from '@/hooks/useSafeRepeat'
import { useCurrentShift } from '@/hooks/useShifts'
import { markPaidHere } from '@/lib/paid-here'
import { changeDue, usualNotesFor } from '@/lib/cash'
import { formatMoney } from '@/lib/money'
import { formatOrderNumber } from '@/lib/order'
import { describeSendFailure } from '@/lib/shortage'
import type { PaymentMethod } from '@/types/bill'
import type { Order } from '@/types/order'
import { paymentSchema } from '@/validation/order'

type PaymentDialogProps = { order: Order; onClose: () => void }

type Values = { method: PaymentMethod; cashReceived: string; cardReference: string }

/** If the kitchen does not have everything yet, the payment also sends it. Only offered for takeaway (PAY-10). */
const alsoSends = ({ orderType, lines }: Order) =>
  orderType === 'TAKEAWAY' && lines.some(({ status }) => status === 'PENDING')

export function PaymentDialog({ order, onClose }: PaymentDialogProps) {
  const shift = useCurrentShift()
  const sends = alsoSends(order)

  return (
    <AppDialog
      title={`Pay ${sends ? 'and send ' : ''}order ${formatOrderNumber(order.id)}`}
      description={
        sends
          ? 'Take the whole amount first. The order then goes to the kitchen, and the bill prints by itself.'
          : 'The whole amount is paid at once, in cash or by card. The bill prints by itself.'
      }
      onClose={onClose}
    >
      <p className="flex items-baseline justify-between gap-4 text-lg font-semibold">
        Total <Money amount={order.total} className="text-2xl" />
      </p>
      {shift.isLoadingError ? (
        <LoadError error={shift.error} onRetry={() => shift.refetch()} />
      ) : shift.isPending ? (
        <ListLoading label="Checking your shift…" rows={2} />
      ) : isReady(shift.data) ? (
        <PaymentForm order={order} onClose={onClose} />
      ) : (
        <ShiftNeeded shift={shift.data ?? null} purpose="take a payment" onClose={onClose} />
      )}
    </AppDialog>
  )
}

function PaymentForm({ order, onClose }: PaymentDialogProps) {
  const pay = usePayOrder(order.id)
  const { once, unsure } = useSafeRepeat()
  const sends = alsoSends(order)

  /** Remembers that this till took the payment, also when the answer is lost. Only then does it give the change. */
  async function payHere(payment: NewPayment) {
    markPaidHere(order.id, true)
    try {
      return await pay.mutateAsync(payment)
    } catch (error) {
      markPaidHere(order.id, isAnswerLost(error))
      const { code } = toApiError(error)
      throw code === 'INSUFFICIENT_STOCK'
        ? new ApiError(code, `${describeSendFailure(error)} No payment was taken, and nothing was sent.`)
        : error
    }
  }

  const initialValues: Values = { method: 'CASH', cashReceived: '', cardReference: '' }

  return (
    <DialogForm
      initialValues={initialValues}
      validationSchema={paymentSchema(order.total)}
      submitLabel={unsure ? 'Try again' : sends ? 'Pay and send' : 'Take payment'}
      pendingLabel="Taking payment…"
      locked={unsure}
      onCancel={onClose}
      onSubmit={async ({ method, cashReceived, cardReference }) => {
        await once((requestKey) =>
          payHere({
            requestKey,
            method,
            expectedTotal: order.total,
            ...(sends && { sendToKitchen: true }),
            ...(method === 'CASH' ? { cashReceived: cashReceived.trim() } : { cardReference: cardReference.trim() }),
          }),
        )
        onClose()
      }}
    >
      <PaymentFields total={order.total} />
    </DialogForm>
  )
}

const methodNames: Record<PaymentMethod, string> = { CASH: 'Cash', CARD: 'Card' }

function PaymentFields({ total }: { total: string }) {
  const { values, setFieldValue } = useFormikContext<Values>()
  const change = changeDue(total, values.cashReceived.trim())

  return (
    <>
      <div role="group" aria-label="Payment method" className="grid grid-cols-2 gap-2">
        {(['CASH', 'CARD'] as const).map((method) => (
          <Button
            key={method}
            type="button"
            variant={method === values.method ? 'default' : 'outline'}
            aria-pressed={method === values.method}
            onClick={() => setFieldValue('method', method)}
          >
            {methodNames[method]}
          </Button>
        ))}
      </div>
      {values.method === 'CASH' ? (
        <>
          <FormField
            name="cashReceived"
            label="Cash received"
            autoFocus
            prefix="Rs."
            inputMode="decimal"
            autoComplete="off"
            className="text-lg"
          />
          <div role="group" aria-label="Usual amounts" className="flex flex-wrap gap-2">
            {usualNotesFor(total).map((amount) => (
              <Button
                key={amount}
                type="button"
                variant="outline"
                onClick={() => setFieldValue('cashReceived', amount)}
              >
                {amount === total ? 'Exact amount' : formatMoney(amount).replace(/\.00$/, '')}
              </Button>
            ))}
          </div>
          {/* A preview while typing. The server works out the change that is recorded. */}
          <p role="status" className="flex min-h-9 items-baseline justify-between gap-4 text-lg font-semibold">
            {change !== undefined && (
              <>
                Change <Money amount={change} className="text-2xl" />
              </>
            )}
          </p>
        </>
      ) : (
        <FormField
          name="cardReference"
          label="Reference (optional)"
          hint="From the card slip. Never enter the card number."
          autoComplete="off"
        />
      )}
    </>
  )
}
