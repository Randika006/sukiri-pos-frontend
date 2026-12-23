import type { FormikHelpers } from 'formik'
import { toSaveError } from '@/api/errors'

/**
 * Shows a failed save on the form: beside each field that the server names, or above the buttons.
 * `status` holds the general message.
 */
export function showFormError<Values extends object>(
  error: unknown,
  values: Values,
  { setFieldError, setStatus }: Pick<FormikHelpers<Values>, 'setFieldError' | 'setStatus'>,
) {
  const failure = toSaveError(error)
  const fields = (failure.problem?.errors ?? []).filter(({ field }) => field in values)
  for (const { field, message } of fields) {
    setFieldError(field, message)
  }
  setStatus(fields.length > 0 ? undefined : failure.message)
}
