import { CircleX, PackageCheck, Printer, TriangleAlert } from 'lucide-react'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useLowStock } from '@/hooks/useReports'
import { formatDay, today } from '@/lib/date'
import { formatQuantity, isZero } from '@/lib/quantity'

export function LowStockView() {
  const { data, isPending, isError, error, refetch } = useLowStock()

  return (
    <section aria-label="Low stock" className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Low stock</h2>
          <p className="text-muted-foreground">
            Ingredients at or below their low stock level on {formatDay(today())}
          </p>
        </div>
        {data && data.length > 0 && (
          <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Print
          </Button>
        )}
      </div>
      {isPending && <ListLoading label="Loading low stock…" rows={4} />}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data?.length === 0 && (
        <EmptyState icon={PackageCheck} title="Nothing is low">
          Every ingredient is above its low stock level.
        </EmptyState>
      )}
      {data && data.length > 0 && (
        <Table className="fold-rows">
          <TableHeader>
            <TableRow>
              <TableHead>Ingredient</TableHead>
              <TableHead className="text-right">In stock</TableHead>
              <TableHead className="text-right">Low at</TableHead>
              <TableHead className="text-right">Shortfall</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map(({ ingredientId, name, unit, quantity, lowStockLevel, shortfall }) => (
              <TableRow key={ingredientId}>
                <TableCell className="min-w-40 py-3 whitespace-normal">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{name}</span>
                    {isZero(quantity) ? (
                      <Badge variant="critical">
                        <CircleX aria-hidden="true" />
                        Out of stock
                      </Badge>
                    ) : (
                      <Badge variant="warning">
                        <TriangleAlert aria-hidden="true" />
                        Low stock
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell data-label="In stock" className="text-right tabular-nums">{formatQuantity(quantity, unit)}</TableCell>
                <TableCell data-label="Low at" className="text-right tabular-nums">{formatQuantity(lowStockLevel, unit)}</TableCell>
                <TableCell data-label="Shortfall" className="text-right font-medium tabular-nums">{formatQuantity(shortfall, unit)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
