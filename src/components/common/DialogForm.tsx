import { Form, Formik, type FormikProps, type FormikValues } from 'formik'
import type { ReactNode } from 'react'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Button } from '@/components/ui/button'
import { useDialogBusy } from '@/context/dialog-busy'
import { showFormError } from '@/lib/form-errors'

type DialogFormProps<Values> = {
  initialValues: Values
  validationSchema: unknown
  /** Close the dialog here after saving. A failure thrown here is shown on the form. */
  onSubmit: (values: Values) => Promise<void>
  onCancel: () => void
  submitLabel: string
  pendingLabel?: string
  /** Stops changes to the fields. The form can still be sent. */
  locked?: boolean
  children: ReactNode | ((form: FormikProps<Values>) => ReactNode)
}

export function DialogForm<Values extends FormikValues>({
  initialValues,
  validationSchema,
  onSubmit,
  onCancel,
  submitLabel,
  pendingLabel = 'Saving…',
  locked = false,
  children,
}: DialogFormProps<Values>) {
  return (
    <Formik
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined)
        try {
          await onSubmit(values)
        } catch (error) {
          showFormError(error, values, helpers)
        }
      }}
    >
      {(form) => (
        <Form noValidate className="min-w-0 space-y-4">
          <ReportBusy busy={form.isSubmitting} />
          <fieldset disabled={locked || form.isSubmitting} className="min-w-0 space-y-4">
            {typeof children === 'function' ? children(form) : children}
          </fieldset>
          <ErrorMessage>{form.status}</ErrorMessage>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={form.isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting ? pendingLabel : submitLabel}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  )
}

function ReportBusy({ busy }: { busy: boolean }) {
  useDialogBusy(busy)
  return null
}
