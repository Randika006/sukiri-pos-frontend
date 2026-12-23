import { useField } from 'formik'
import { useId, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type FormFieldProps = Omit<ComponentProps<typeof Input>, 'name'> & {
  name: string
  label: string
  hint?: string
}

/** A labelled Formik text field with its hint and error */
export function FormField({ name, label, hint, ...input }: FormFieldProps) {
  const id = useId()
  const [field, { touched, error }] = useField<string>(name)
  const shownError = touched ? error : undefined
  const describedBy = [hint && `${id}-hint`, shownError && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={Boolean(shownError)}
        aria-describedby={describedBy || undefined}
        {...input}
        {...field}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {shownError && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {shownError}
        </p>
      )}
    </div>
  )
}
