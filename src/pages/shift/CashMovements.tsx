import { Money } from '@/components/common/Money'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/date'
import type { CashMovement } from '@/types/shift'

export function CashMovements({ movements }: { movements: CashMovement[] }) {
  if (movements.length === 0) {
    return <p className="text-muted-foreground">No cash was put in or taken out yet, apart from sales.</p>
  }
  return (
    <Table aria-label="Cash in and out">
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {movements.map(({ id, type, amount, reason, createdBy, createdAt }) => (
          <TableRow key={id}>
            <TableCell>
              {formatDateTime(createdAt)}
              <p className="text-muted-foreground">{createdBy}</p>
            </TableCell>
            <TableCell className="min-w-40 whitespace-normal wrap-anywhere">{reason}</TableCell>
            <TableCell className="text-right">
              <span className="text-muted-foreground">{type === 'IN' ? 'In ' : 'Out '}</span>
              <Money amount={amount} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
