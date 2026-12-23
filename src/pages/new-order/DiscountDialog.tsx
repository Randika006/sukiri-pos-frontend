import { useState } from 'react'
import type { DiscountChange } from '@/api/orders'
import { toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField, SelectField } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCurrentUser } from '@/context/auth-context'
import { useSettings } from '@/hooks/useSettings'
import { plainQuantity } from '@/lib/quantity'
import type { DiscountType, OrderDiscount } from '@/types/order'
import { discountSchema } from '@/validation/order'

type DiscountDialogProps = {
  title: string
  /** The discount there is now, if any */
  discount: OrderDiscount | null
  onSave: (discount: DiscountChange) => Promise<unknown>
  onClose: () => void
}

type Values = { type: DiscountType; value: string; reason: string }

export function DiscountDialog({ title, discount, onSave, onClose }: DiscountDialogProps) {
  const isAdmin = useCurrentUser().role === 'ADMIN'
  const limit = useSettings().data?.cashierDiscountLimit
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string>()

  async function remove() {
    setRemoving(true)
    setError(undefined)
    try {
      await onSave({})
      onClose()
    } catch (failure) {
      setError(toApiError(failure).message)
      setRemoving(false)
    }
  }

  const initialValues: Values = {
    type: discount?.type ?? 'PERCENT',
    value: discount ? plainQuantity(discount.value) : '',
    reason: discount?.reason ?? '',
  }
  return (
    <AppDialog
      title={title}
      description={
        limit && !isAdmin
          ? `All discounts together can be up to ${plainQuantity(limit)}% of the order. Above that, an admin must approve.`
          : 'It is taken off before service charge and VAT.'
      }
      onClose={onClose}
      busy={removing}
    >
      <DialogForm
        initialValues={initialValues}
        validationSchema={discountSchema}
        submitLabel="Apply discount"
        pendingLabel="Applying…"
        locked={removing}
        onCancel={onClose}
        onSubmit={async ({ type, value, reason }) => {
          await onSave({ type, value: value.trim(), reason: reason.trim() })
          onClose()
        }}
      >
        {({ values }) => (
          <>
            <SelectField name="type" label="Type">
              <NativeSelectOption value="PERCENT">Percentage</NativeSelectOption>
              <NativeSelectOption value="AMOUNT">Fixed amount</NativeSelectOption>
            </SelectField>
            <FormField
              name="value"
              label="Discount"
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              {...(values.type === 'PERCENT' ? { suffix: '%' } : { prefix: 'Rs.' })}
            />
            <FormField
              name="reason"
              label="Reason"
              hint={limit && `Needed above ${plainQuantity(limit)}%.`}
              autoComplete="off"
            />
            {discount && (
              <Button type="button" variant="destructive" disabled={removing} onClick={remove}>
                {removing ? 'Removing…' : 'Remove discount'}
              </Button>
            )}
            <ErrorMessage>{error}</ErrorMessage>
          </>
        )}
      </DialogForm>
    </AppDialog>
  )
}
