import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { OrderDialog } from '@/components/order/OrderDialog'
import { Button } from '@/components/ui/button'
import { formatOrderNumber, isOpen, orderStatusNames } from '@/lib/order'
import { LowStockLink } from './LowStockLink'
import { Menu } from './Menu'
import { OrderPanel } from './OrderPanel'
import { PaidOrder } from './PaidOrder'
import { useOrderEditor, type Draft } from './useOrderEditor'

/** The address holds the order number, so that a reload or another till can open the same order. */
export function NewOrderPage() {
  const location = useLocation()
  const [params] = useSearchParams()
  const orderId = Number(params.get('order')) || undefined
  // Saving a new order changes the address but is still the same work. Any other visit starts afresh.
  const session = (location.state as { session?: string } | null)?.session ?? location.key
  return <OrderScreen key={session} session={session} orderId={orderId} />
}

function OrderScreen({ session, orderId }: { session: string; orderId?: number }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Draft>({ orderType: 'DINE_IN', tableRef: '', customer: null })
  const editor = useOrderEditor(orderId, draft, (id) =>
    navigate({ search: `?order=${id}` }, { replace: true, state: { session } }),
  )
  const { data: order, isError, error, refetch } = editor.query

  if (orderId !== undefined && !order) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">Order {formatOrderNumber(orderId)}</h1>
        {isError ? (
          <>
            <LoadError error={error} onRetry={() => refetch()} />
            <StartAnother />
          </>
        ) : (
          <ListLoading label="Loading the order…" />
        )}
      </section>
    )
  }
  if (order?.status === 'PAID' || order?.status === 'VOIDED') {
    return <PaidOrder order={order} next={<StartAnother />} />
  }
  if (order && !isOpen(order.status)) {
    return <ClosedOrder orderId={order.id} status={orderStatusNames[order.status]} />
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{order ? `Order ${formatOrderNumber(order.id)}` : 'New order'}</h1>
        <div className="flex flex-wrap gap-2">
          <LowStockLink />
          {order && <StartAnother />}
        </div>
      </div>
      <div className="grid gap-6 md:gap-4 lg:gap-6 md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Menu onChoose={editor.addItem} />
        <OrderPanel order={order} draft={draft} onDraftChange={setDraft} editor={editor} />
      </div>
      {editor.approvalDialog}
    </section>
  )
}

function StartAnother() {
  return (
    <Button asChild variant="outline">
      <Link to="/new-order">Start another order</Link>
    </Button>
  )
}

function ClosedOrder({ orderId, status }: { orderId: number; status: string }) {
  const [viewing, setViewing] = useState(false)
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Order {formatOrderNumber(orderId)}</h1>
      <p>{status}. This order can no longer be changed.</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setViewing(true)}>
          View order
        </Button>
        <StartAnother />
      </div>
      {viewing && <OrderDialog orderId={orderId} onClose={() => setViewing(false)} />}
    </section>
  )
}
