import { useFormikContext } from 'formik'
import { useEffect, useRef, type RefObject } from 'react'

/**
 * After a refused form, puts the cursor in the first wrong box, or back in the form when no box is to blame. The boxes are
 * switched off while saving, which would otherwise leave the keyboard nowhere.
 */
export function useFocusOnError(form: RefObject<HTMLElement | null>, retype?: string) {
  const { isSubmitting, errors, status } = useFormikContext()
  const wasSubmitting = useRef(false)
  const failed = Boolean(status) || Object.keys(errors).length > 0

  useEffect(() => {
    const root = form.current
    if (wasSubmitting.current && !isSubmitting && failed && root) {
      const wrong = root.querySelector<HTMLElement>('[aria-invalid="true"]')
      const again = retype ? root.querySelector<HTMLElement>(`[name="${retype}"]`) : null
      const lost = !root.contains(document.activeElement)
      const target = wrong ?? again ?? (lost ? root.querySelector<HTMLElement>('input:enabled, textarea:enabled') : null)
      target?.focus()
      wrong?.scrollIntoView?.({ block: 'center' })
    }
    wasSubmitting.current = isSubmitting
  }, [form, retype, isSubmitting, failed])
}
