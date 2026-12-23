import { useState, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'

/** The server knows no earlier business days. */
const FIRST = '2000-01-01'

type DateInputProps = Omit<ComponentProps<typeof Input>, 'type' | 'value' | 'onChange' | 'min'> & {
  /** Such as "2026-12-24", or empty */
  value: string
  onChange: (date: string) => void
  max?: string
}

/** While a year is being typed, the date is not a real one yet, such as 0002. Only a possible date is reported. */
export function DateInput({ value, onChange, max = '2999-12-31', ...input }: DateInputProps) {
  const [typed, setTyped] = useState<string>()
  return (
    <Input
      {...input}
      type="date"
      min={FIRST}
      max={max}
      value={typed ?? value}
      onBlur={() => setTyped(undefined)}
      onChange={(event) => {
        const date = event.target.value
        if (date === '' || (date >= FIRST && date <= max)) {
          setTyped(undefined)
          onChange(date)
        } else {
          setTyped(date)
        }
      }}
    />
  )
}
