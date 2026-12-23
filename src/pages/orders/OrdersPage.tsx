import { ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Pagination } from '@/components/common/Pagination'
import { SearchBox } from '@/components/common/SearchBox'
import { OrderDialog } from '@/components/order/OrderDialog'
import { OrderTable } from '@/components/order/OrderTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useOrders } from '@/hooks/useOrders'
import { formatOrderNumber, isOpen, orderStatusNames } from '@/lib/order'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/order'

const LONGEST_NUMBER = 12

export function OrdersPage() {
  const [number, setNumber] = useState('')
  const [show, setShow] = useState<'OPEN' | 'ALL' | OrderStatus>('OPEN')
  const [date, setDate] = useState('')
  const [page, setPage] = useState(0)
  const [viewing, setViewing] = useState<number>()

  const wanted = useDebouncedValue(number)
  const orders = useOrders(
    // A number finds its order whatever the other filters say.
    wanted
      ? { number: wanted, page: 0 }
      : {
          open: show === 'OPEN' || undefined,
          status: show === 'OPEN' || show === 'ALL' ? undefined : show,
          date: date || undefined,
          page,
        },
  )

  /** A new filter starts again from the first page. */
  function filter(change: () => void) {
    change()
    setPage(0)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Button asChild>
          <Link to="/new-order">Start an order</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox
          label="Order number"
          value={number}
          onChange={(value) => filter(() => setNumber(value.replace(/\D/g, '').slice(0, LONGEST_NUMBER)))}
        />
        <NativeSelect
          aria-label="Show"
          value={show}
          disabled={number !== ''}
          onChange={(event) => filter(() => setShow(event.target.value as typeof show))}
        >
          <NativeSelectOption value="OPEN">Open orders</NativeSelectOption>
          <NativeSelectOption value="ALL">All orders</NativeSelectOption>
          {(['PAID', 'CANCELLED', 'VOIDED'] as const).map((status) => (
            <NativeSelectOption key={status} value={status}>
              {orderStatusNames[status]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Input
          type="date"
          aria-label="Day started"
          className="w-auto"
          value={date}
          disabled={number !== ''}
          onChange={(event) => filter(() => setDate(event.target.value))}
        />
      </div>

      {orders.isPending && <ListLoading label="Loading orders…" />}
      {orders.isError && <LoadError error={orders.error} onRetry={() => orders.refetch()} />}
      {orders.data?.content.length === 0 && (
        <EmptyState icon={ClipboardList} title={show === 'OPEN' && !wanted && !date ? 'No open orders' : 'No orders found'}>
          {show === 'OPEN' && !wanted && !date
            ? 'Every order is finished. To see past orders, choose All orders.'
            : 'Try a different number, status or day.'}
        </EmptyState>
      )}
      {orders.data && orders.data.content.length > 0 && (
        <div
          aria-busy={orders.isPlaceholderData}
          className={cn('space-y-4 transition-opacity', orders.isPlaceholderData && 'opacity-60')}
        >
          <OrderTable
            orders={orders.data.content}
            showCustomer
            action={({ id, status }) =>
              isOpen(status) ? (
                <Button asChild variant="outline">
                  <Link to={`/new-order?order=${id}`} aria-label={`Open order ${formatOrderNumber(id)}`}>
                    Open
                  </Link>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  aria-label={`View order ${formatOrderNumber(id)}`}
                  onClick={() => setViewing(id)}
                >
                  View
                </Button>
              )
            }
          />
          <Pagination page={orders.data} noun="orders" onChange={setPage} />
        </div>
      )}
      {viewing !== undefined && <OrderDialog orderId={viewing} onClose={() => setViewing(undefined)} />}
    </section>
  )
}
