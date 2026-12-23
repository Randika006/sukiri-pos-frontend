import { Form, Formik, type FormikProps, type FormikValues } from 'formik'
import type { KeyboardEvent, ReactNode } from 'react'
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
  cancelLabel?: string
  /** Red, for what cannot be undone */
  destructive?: boolean
  /** Stops changes to the fields. The form can still be sent. */
  locked?: boolean
  /** For what cannot be undone: Enter goes to the next box instead of saving */
  enterMovesOn?: boolean
  children: ReactNode | ((form: FormikProps<Values>) => ReactNode)
}

export function DialogForm<Values extends FormikValues>({
  initialValues,
  validationSchema,
  onSubmit,
  onCancel,
  submitLabel,
  pendingLabel = 'Saving…',
  cancelLabel = 'Cancel',
  destructive = false,
  locked = false,
  enterMovesOn = false,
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
        <Form noValidate className="min-w-0 space-y-4" onKeyDown={enterMovesOn ? moveOn : undefined}>
          <ReportBusy busy={form.isSubmitting} />
          <fieldset disabled={locked || form.isSubmitting} className="min-w-0 space-y-4">
            {typeof children === 'function' ? children(form) : children}
          </fieldset>
          <ErrorMessage>{form.status}</ErrorMessage>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={form.isSubmitting}>
              {cancelLabel}
            </Button>
            <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={form.isSubmitting}>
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

/** From box to box, and then to the button that saves */
function moveOn(event: KeyboardEvent<HTMLFormElement>) {
  if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) {
    return
  }
  event.preventDefault()
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('input:enabled, button[type=submit]')]
  stops[stops.indexOf(event.target) + 1]?.focus()
}
