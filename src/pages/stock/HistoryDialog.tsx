import { useState } from 'react'
import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { Pagination } from '@/components/common/Pagination'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useMovements } from '@/hooks/useStock'
import { formatDateTime } from '@/lib/date'
import { formatQuantity } from '@/lib/quantity'
import type { Ingredient, MovementType } from '@/types/stock'

const typeNames: Record<MovementType, string> = {
  RECEIVED: 'Delivery',
  KOT_USAGE: 'Used in orders',
  WASTAGE: 'Wastage',
  ADJUSTMENT: 'Correction',
}

type HistoryDialogProps = { ingredient: Ingredient; onClose: () => void }

export function HistoryDialog({ ingredient, onClose }: HistoryDialogProps) {
  const [page, setPage] = useState(0)
  const movements = useMovements(ingredient.id, page)

  return (
    <AppDialog
      title={`Stock history of ${ingredient.name}`}
      description="Newest first. Entries cannot be changed; fix a mistake with a correction."
      onClose={onClose}
      className="sm:max-w-3xl"
    >
      {movements.isPending && <ListLoading label="Loading the history…" rows={4} />}
      {movements.isError && <LoadError error={movements.error} onRetry={() => movements.refetch()} />}
      {movements.data?.content.length === 0 && <p>No stock has been recorded yet.</p>}
      {movements.data && movements.data.content.length > 0 && (
        <div className="min-w-0 space-y-4">
          <Table className="fold-rows">
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>What</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead className="text-right">Stock after</TableHead>
                <TableHead>By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.data.content.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>{formatDateTime(movement.createdAt)}</TableCell>
                  <TableCell className="min-w-40 whitespace-normal">
                    <span className="font-medium">{typeNames[movement.type]}</span>
                    {movement.reason && <p className="text-muted-foreground">{movement.reason}</p>}
                    {movement.delivery && (
                      <p className="text-muted-foreground">
                        <Money amount={movement.delivery.costBeforeVat} /> before VAT
                      </p>
                    )}
                  </TableCell>
                  <TableCell data-label="Change" className="text-right tabular-nums">
                    {movement.quantityChange.startsWith('-') ? '' : '+'}
                    {formatQuantity(movement.quantityChange, ingredient.unit)}
                  </TableCell>
                  <TableCell data-label="Stock after" className="text-right tabular-nums">
                    {formatQuantity(movement.quantityAfter, ingredient.unit)}
                  </TableCell>
                  <TableCell data-label="By">{movement.createdBy}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={movements.data} noun="entries" onChange={setPage} />
        </div>
      )}
    </AppDialog>
  )
}
