import { useState } from 'react'
import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { SearchBox } from '@/components/common/SearchBox'
import { CustomerDialog } from '@/components/customer/CustomerDialog'
import { Button } from '@/components/ui/button'
import { useCustomers } from '@/hooks/useCustomers'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatPhone } from '@/lib/phone'
import type { OrderCustomer } from '@/types/order'

type CustomerPickerProps = { onChoose: (customer: OrderCustomer) => void; onClose: () => void }

/** Finds or adds a customer without leaving the order (CUS-03). */
export function CustomerPicker({ onChoose, onClose }: CustomerPickerProps) {
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const wanted = search.trim()
  const customers = useCustomers({ search: useDebouncedValue(wanted), includeInactive: false, page: 0 })
  const found = customers.data?.content ?? []

  if (adding) {
    return <CustomerDialog searched={wanted} onClose={() => setAdding(false)} onSaved={onChoose} />
  }
  return (
    <AppDialog title="Choose a customer" description="An order does not need a customer." onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchBox label="Search by name or phone" value={search} onChange={setSearch} />
          <Button variant="outline" onClick={() => setAdding(true)}>
            Add new
          </Button>
        </div>
        {customers.isPending && <ListLoading label="Loading customers…" rows={3} />}
        {customers.isError && <LoadError error={customers.error} onRetry={() => customers.refetch()} />}
        {customers.data && found.length === 0 && <p className="text-muted-foreground">No customers found.</p>}
        {found.length > 0 && (
          <ul className="max-h-80 divide-y overflow-y-auto border-y">
            {found.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  className="flex min-h-12 w-full items-center justify-between gap-4 px-2 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => onChoose(customer)}
                >
                  <span className="font-medium wrap-anywhere">{customer.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{formatPhone(customer.phone)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {customers.data && customers.data.totalPages > 1 && (
          <p className="text-sm text-muted-foreground">Showing the first {found.length}. Search to find others.</p>
        )}
      </div>
    </AppDialog>
  )
}
