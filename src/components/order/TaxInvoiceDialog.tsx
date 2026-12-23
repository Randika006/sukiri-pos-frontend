import { toast } from 'sonner'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, SwitchField, TextareaField } from '@/components/common/FormField'
import { ListLoading } from '@/components/common/ListStates'
import { useCustomer } from '@/hooks/useCustomers'
import { useIssueTaxInvoice } from '@/hooks/useTaxInvoices'
import { formatOrderNumber } from '@/lib/order'
import type { Order } from '@/types/order'
import { buyerSchema } from '@/validation/taxInvoice'

export function TaxInvoiceDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const issue = useIssueTaxInvoice(order.id)
  const customer = useCustomer(order.customer?.id)

  return (
    <AppDialog
      title={`Tax invoice for order ${formatOrderNumber(order.id)}`}
      description="Only for a buyer who asks for one. Copy the details from their VAT certificate: an issued invoice cannot be changed."
      onClose={onClose}
    >
      {/* Details that cannot be loaded are simply typed. */}
      {customer.isLoading ? (
        <ListLoading label="Loading the customer…" rows={3} />
      ) : (
        <DialogForm
          initialValues={{
            governmentBody: false,
            buyerTin: customer.data?.tin ?? '',
            buyerName: customer.data?.name ?? '',
            buyerAddress: customer.data?.address ?? '',
          }}
          validationSchema={buyerSchema}
          submitLabel="Issue and print"
          pendingLabel="Issuing…"
          onCancel={onClose}
          onSubmit={async ({ governmentBody, buyerTin, buyerName, buyerAddress }) => {
            const { number } = await issue.mutateAsync({
              governmentBody,
              buyerTin: buyerTin.trim(),
              buyerName: buyerName.trim(),
              buyerAddress: buyerAddress.trim(),
            })
            toast.success(`Tax invoice ${number} was issued.`)
            onClose()
          }}
        >
          {({ values }) => (
            <>
              <FormField
                name="buyerTin"
                label={values.governmentBody ? 'Buyer’s TIN (optional)' : 'Buyer’s TIN'}
                hint="9 digits"
                inputMode="numeric"
                autoComplete="off"
              />
              <FormField name="buyerName" label="Buyer’s name" autoComplete="off" />
              <TextareaField name="buyerAddress" label="Buyer’s address" rows={2} />
              <SwitchField
                name="governmentBody"
                label="The buyer is a government body"
                hint="Such as a ministry or provincial council. It may have no TIN."
              />
            </>
          )}
        </DialogForm>
      )}
    </AppDialog>
  )
}
