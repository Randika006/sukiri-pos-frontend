import { useState } from 'react'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Pagination } from '@/components/common/Pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useShifts } from '@/hooks/useShifts'
import { describeDifference } from '@/lib/cash'
import { formatDateTime } from '@/lib/date'

/** For admins, who can also close a shift that someone left open */
export function AllShifts({ onChoose }: { onChoose: (shiftId: number) => void }) {
  const [page, setPage] = useState(0)
  const shifts = useShifts(page)

  return (
    <section aria-label="All shifts" className="space-y-4">
      <h2 className="text-lg font-semibold">All shifts</h2>
      {shifts.isPending && <ListLoading label="Loading shifts…" rows={3} />}
      {shifts.isError && <LoadError error={shifts.error} onRetry={() => shifts.refetch()} />}
      {shifts.data?.content.length === 0 && <p className="text-muted-foreground">No shifts yet.</p>}
      {shifts.data && shifts.data.content.length > 0 && (
        <>
          <Table className="fold-rows">
            <TableHeader>
              <TableRow>
                <TableHead>Cashier</TableHead>
                <TableHead>Opened</TableHead>
                <TableHead>Closed</TableHead>
                <TableHead>Difference</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shifts.data.content.map(({ id, userName, status, overdue, openedAt, closedAt, difference }) => (
                <TableRow key={id}>
                  <TableCell className="py-3 font-medium">{userName}</TableCell>
                  <TableCell data-label="Opened">
                    <div className="flex flex-wrap items-center gap-2">
                      {formatDateTime(openedAt)}
                      {overdue && <Badge variant="critical">From an earlier day</Badge>}
                    </div>
                  </TableCell>
                  <TableCell data-label="Closed">
                    {closedAt ? formatDateTime(closedAt) : <Badge variant="warning">Still open</Badge>}
                  </TableCell>
                  <TableCell data-label="Difference">{difference && describeDifference(difference)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      aria-label={`${status === 'CLOSED' ? 'View' : 'Close'} the shift of ${userName}, ${formatDateTime(openedAt)}`}
                      onClick={() => onChoose(id)}
                    >
                      {status === 'CLOSED' ? 'View' : 'Close'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={shifts.data} noun="shifts" onChange={setPage} />
        </>
      )}
    </section>
  )
}
