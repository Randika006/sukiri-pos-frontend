import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'

type MoneyProps = {
  /** Amount as the API sends it, such as "1200.00" */
  amount: string
  className?: string
}

export function Money({ amount, className }: MoneyProps) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>
      {formatMoney(amount)}
    </span>
  )
}
