import { useState } from 'react'
import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { Pagination } from '@/components/common/Pagination'
import { OrderTable } from '@/components/order/OrderTable'
import { useCustomerOrders } from '@/hooks/useOrders'
import type { Customer } from '@/types/customer'

export function CustomerOrdersDialog({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const [page, setPage] = useState(0)
  const history = useCustomerOrders(customer.id, page)

  return (
    <AppDialog
      title={`Orders of ${customer.name}`}
      description="Newest first. The total counts paid orders only."
      onClose={onClose}
      className="sm:max-w-3xl"
    >
      {history.isPending && <ListLoading label="Loading orders…" rows={4} />}
      {history.isError && <LoadError error={history.error} onRetry={() => history.refetch()} />}
      {history.data && (
        <div className="min-w-0 space-y-4">
          <p>
            Total spent: <Money amount={history.data.totalSpent} className="font-semibold" />
          </p>
          {history.data.orders.content.length === 0 ? (
            <p className="text-muted-foreground">No orders yet.</p>
          ) : (
            <OrderTable orders={history.data.orders.content} />
          )}
          <Pagination page={history.data.orders} noun="orders" onChange={setPage} />
        </div>
      )}
    </AppDialog>
  )
}
