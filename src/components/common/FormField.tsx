import { useField } from 'formik'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

type FieldProps = {
  name: string
  label: string
  hint?: string
  /** Keeps the label for screen readers only, where a heading above already shows it */
  hideLabel?: boolean
}

/** Connects a control to Formik, and to its label, hint and error */
function useFormField({ name, label, hint, hideLabel }: FieldProps) {
  const id = useId()
  const [field, { touched, error }] = useField<string>(name)
  const shownError = touched ? error : undefined

  function frame(control: ReactNode) {
    return (
      <div className="min-w-0 space-y-2">
        <Label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
          {label}
        </Label>
        {control}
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

  const describedBy = [hint && `${id}-hint`, shownError && `${id}-error`].filter(Boolean).join(' ')
  const control = {
    ...field,
    id,
    'aria-invalid': Boolean(shownError),
    'aria-describedby': describedBy || undefined,
  }
  return { control, frame }
}

type FormFieldProps = Omit<ComponentProps<typeof Input>, 'name' | 'prefix'> &
  FieldProps & {
    /** Shown inside the box, such as "Rs." or "g" */
    prefix?: string
    suffix?: string
  }

/** A labelled Formik text field with its hint and error */
export function FormField({ name, label, hint, hideLabel, prefix, suffix, className, ...input }: FormFieldProps) {
  const { control, frame } = useFormField({ name, label, hint, hideLabel })
  return frame(
    <div className="relative">
      {prefix && <Adornment className="left-3">{prefix}</Adornment>}
      <Input className={cn(prefix && 'pl-10', suffix && 'pr-11', className)} {...input} {...control} />
      {suffix && <Adornment className="right-3">{suffix}</Adornment>}
    </div>,
  )
}

function Adornment({ className, children }: { className: string; children: string }) {
  return (
    <span
      className={cn('pointer-events-none absolute inset-y-0 flex items-center text-sm text-muted-foreground', className)}
    >
      {children}
    </span>
  )
}

type SelectFieldProps = Omit<ComponentProps<typeof NativeSelect>, 'name'> & FieldProps

export function SelectField({ name, label, hint, hideLabel, ...select }: SelectFieldProps) {
  const { control, frame } = useFormField({ name, label, hint, hideLabel })
  return frame(<NativeSelect className="w-full" {...select} {...control} />)
}

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, 'name'> & FieldProps

export function TextareaField({ name, label, hint, hideLabel, ...textarea }: TextareaFieldProps) {
  const { control, frame } = useFormField({ name, label, hint, hideLabel })
  return frame(<Textarea {...textarea} {...control} />)
}

type SwitchFieldProps = Pick<FieldProps, 'name' | 'label' | 'hint'>

/** An on/off choice held by Formik as true or false */
export function SwitchField({ name, label, hint }: SwitchFieldProps) {
  const id = useId()
  const [{ value }, , { setValue }] = useField<boolean>(name)
  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Label htmlFor={id}>{label}</Label>
        <Switch
          id={id}
          checked={value}
          onCheckedChange={(checked) => setValue(checked)}
          aria-describedby={hint && `${id}-hint`}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
