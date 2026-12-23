import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, TextareaField } from '@/components/common/FormField'
import { useCreateCustomer, useUpdateCustomer } from '@/hooks/useCustomers'
import { formatPhone, looksLikePhone } from '@/lib/phone'
import type { Customer } from '@/types/customer'
import { customerSchema } from '@/validation/customer'

type CustomerDialogProps = {
  /** Left out when adding a customer */
  customer?: Customer
  /** What was searched for, used as the name or phone of a new customer */
  searched?: string
  onClose: () => void
  onSaved: (customer: Customer) => void
}

export function CustomerDialog({ customer, searched = '', onClose, onSaved }: CustomerDialogProps) {
  const createCustomer = useCreateCustomer()
  const updateCustomer = useUpdateCustomer()
  const searchedPhone = looksLikePhone(searched)

  return (
    <AppDialog
      title={customer ? `Edit ${customer.name}` : 'Add customer'}
      description={customer ? 'Changes apply to new orders.' : 'Only the name and phone number are needed.'}
      onClose={onClose}
    >
      <DialogForm
        initialValues={{
          name: customer?.name ?? (searchedPhone ? '' : searched),
          phone: customer ? formatPhone(customer.phone) : searchedPhone ? searched : '',
          email: customer?.email ?? '',
          address: customer?.address ?? '',
          tin: customer?.tin ?? '',
          notes: customer?.notes ?? '',
        }}
        validationSchema={customerSchema}
        submitLabel={customer ? 'Save' : 'Add customer'}
        onCancel={onClose}
        onSubmit={async (values) => {
          const details = {
            name: values.name.trim(),
            phone: values.phone.trim(),
            email: values.email.trim(),
            address: values.address.trim(),
            tin: values.tin.trim(),
            notes: values.notes.trim(),
          }
          onSaved(
            customer
              ? await updateCustomer.mutateAsync({ ...customer, ...details })
              : await createCustomer.mutateAsync(details),
          )
        }}
      >
        <FormField name="name" label="Name" autoComplete="off" />
        <FormField name="phone" label="Phone" type="tel" autoComplete="off" />
        <FormField name="email" label="Email (optional)" type="email" autoComplete="off" />
        <TextareaField name="address" label="Address (optional)" rows={2} />
        <FormField
          name="tin"
          label="TIN (optional)"
          hint="9 digits. Only for a business that needs tax invoices."
          inputMode="numeric"
          autoComplete="off"
        />
        <TextareaField name="notes" label="Notes (optional)" rows={2} />
      </DialogForm>
    </AppDialog>
  )
}
