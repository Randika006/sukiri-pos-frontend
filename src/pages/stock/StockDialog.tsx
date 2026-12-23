import { useFormikContext } from 'formik'
import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError, toApiError } from '@/api/errors'
import type { StockChange } from '@/api/stock'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, SelectField, SwitchField } from '@/components/common/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSettings } from '@/hooks/useSettings'
import { useChangeStock } from '@/hooks/useStock'
import { addQuantities, formatQuantity, isZero, unitSymbols } from '@/lib/quantity'
import type { Ingredient } from '@/types/stock'
import { quantity as quantitySchema } from '@/validation/decimal'
import { adjustmentSchema, deliverySchema, wastageSchema } from '@/validation/stock'

type StockDialogProps = { ingredient: Ingredient; onClose: () => void }

type WithoutKey<T> = T extends unknown ? Omit<T, 'requestKey'> : never

export function StockDialog({ ingredient, onClose }: StockDialogProps) {
  const changeStock = useChangeStock(ingredient.id)
  // Only a hint for the form: the server applies the real setting.
  const vatRegistered = useSettings().data?.vatRegistered ?? true
  // One key for as long as the dialog is open, so that a repeat after a lost connection is counted once.
  const [requestKey] = useState(() => crypto.randomUUID())
  const [unsure, setUnsure] = useState(false)

  async function save(change: WithoutKey<StockChange>) {
    try {
      const movement = await changeStock.mutateAsync({ ...change, requestKey } as StockChange)
      toast.success(`${ingredient.name}: ${formatQuantity(movement.quantityAfter, ingredient.unit)} in stock.`)
      onClose()
    } catch (error) {
      const failure = toApiError(error)
      // Without a clear answer the change may have been saved. Its details must stay the same until it is known.
      const answerLost = failure.code === 'NETWORK_ERROR' || failure.code === 'UNKNOWN_ERROR'
      setUnsure(answerLost)
      throw answerLost
        ? new ApiError(
            failure.code,
            'The connection was lost, so this may or may not have been saved. Try again: it will be counted only once.',
          )
        : failure
    }
  }

  const form = { onCancel: onClose, locked: unsure }
  const submitLabel = (label: string) => (unsure ? 'Try again' : label)

  return (
    <AppDialog
      title={`Update stock of ${ingredient.name}`}
      description={`In stock now: ${formatQuantity(ingredient.quantity, ingredient.unit)}`}
      onClose={onClose}
      className="sm:max-w-md"
    >
      <Tabs defaultValue="deliveries" className="min-w-0 gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="deliveries" disabled={unsure}>
            Delivery
          </TabsTrigger>
          <TabsTrigger value="adjustments" disabled={unsure}>
            Correction
          </TabsTrigger>
          <TabsTrigger value="wastage" disabled={unsure}>
            Wastage
          </TabsTrigger>
        </TabsList>

        <TabsContent value="deliveries">
          <DialogForm
            {...form}
            initialValues={{ quantity: '', costBeforeVat: '', vatPaid: '', vatReclaimable: true }}
            validationSchema={deliverySchema}
            submitLabel={submitLabel('Add delivery')}
            onSubmit={({ quantity, costBeforeVat, vatPaid, vatReclaimable }) =>
              save({
                kind: 'deliveries',
                quantity: quantity.trim(),
                costBeforeVat: costBeforeVat.trim(),
                vatPaid: vatPaid.trim() || '0',
                vatReclaimable: vatReclaimable && vatRegistered,
              })
            }
          >
            <QuantityField ingredient={ingredient} label="Quantity received" />
            <FormField
              name="costBeforeVat"
              label="Total cost before VAT"
              hint="For the whole delivery, not for each unit."
              prefix="Rs."
              inputMode="decimal"
              autoComplete="off"
            />
            <FormField
              name="vatPaid"
              label="VAT paid (optional)"
              prefix="Rs."
              inputMode="decimal"
              autoComplete="off"
            />
            <VatSwitch vatRegistered={vatRegistered} />
          </DialogForm>
        </TabsContent>

        <TabsContent value="adjustments">
          <DialogForm
            {...form}
            initialValues={{ direction: 'remove', quantity: '', reason: '' }}
            validationSchema={adjustmentSchema}
            submitLabel={submitLabel('Save correction')}
            onSubmit={({ direction, quantity, reason }) =>
              save({
                kind: 'adjustments',
                quantityChange: `${direction === 'remove' ? '-' : ''}${quantity.trim()}`,
                reason: reason.trim(),
              })
            }
          >
            {({ values }) => (
              <>
                <p className="text-muted-foreground">
                  Use this when a count does not match. Record new stock as a delivery, so that its cost is known.
                </p>
                <SelectField name="direction" label="Change">
                  <NativeSelectOption value="remove">Remove from stock</NativeSelectOption>
                  <NativeSelectOption value="add">Add to stock</NativeSelectOption>
                </SelectField>
                <QuantityField
                  ingredient={ingredient}
                  label={values.direction === 'remove' ? 'Quantity to remove' : 'Quantity to add'}
                  removes={values.direction === 'remove'}
                />
                <FormField name="reason" label="Reason" placeholder="Such as: weekly count" autoComplete="off" />
              </>
            )}
          </DialogForm>
        </TabsContent>

        <TabsContent value="wastage">
          <DialogForm
            {...form}
            initialValues={{ quantity: '', reason: '' }}
            validationSchema={wastageSchema}
            submitLabel={submitLabel('Record wastage')}
            onSubmit={({ quantity, reason }) =>
              save({ kind: 'wastage', quantity: quantity.trim(), reason: reason.trim() })
            }
          >
            <QuantityField ingredient={ingredient} label="Quantity lost" removes />
            <FormField
              name="reason"
              label="Reason (optional)"
              placeholder="Such as: spoiled or spilled"
              autoComplete="off"
            />
          </DialogForm>
        </TabsContent>
      </Tabs>
    </AppDialog>
  )
}

type QuantityFieldProps = { ingredient: Ingredient; label: string; removes?: boolean }

/** Shows what will be left, as a check while typing. The server works out the real quantity. */
function QuantityField({ ingredient: { quantity: held, unit }, label, removes = false }: QuantityFieldProps) {
  const { values } = useFormikContext<{ quantity: string }>()
  const typed = values.quantity.trim()

  let hint: string | undefined
  if (typed && quantitySchema().isValidSync(typed)) {
    const after = addQuantities(held, removes ? `-${typed}` : typed)
    hint = after.startsWith('-')
      ? `Only ${formatQuantity(held, unit)} in stock.`
      : `Stock after this: ${formatQuantity(after, unit)}`
  }
  return (
    <FormField
      name="quantity"
      label={label}
      hint={hint}
      suffix={unitSymbols[unit]}
      inputMode="decimal"
      autoComplete="off"
    />
  )
}

function VatSwitch({ vatRegistered }: { vatRegistered: boolean }) {
  const { values } = useFormikContext<{ vatPaid: string; vatReclaimable: boolean }>()
  if (!values.vatPaid.trim() || isZero(values.vatPaid.trim())) {
    return null
  }
  if (!vatRegistered) {
    return (
      <p className="text-sm text-muted-foreground">
        It is added to the ingredient’s cost, because the business is not VAT-registered.
      </p>
    )
  }
  return (
    <SwitchField
      name="vatReclaimable"
      label="You can claim this VAT back"
      hint={
        values.vatReclaimable
          ? 'It is not counted in the ingredient’s cost.'
          : 'It is added to the ingredient’s cost.'
      }
    />
  )
}
