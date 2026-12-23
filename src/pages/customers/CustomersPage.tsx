import { ClipboardList, Contact, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { IconButton } from '@/components/common/IconButton'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Pagination } from '@/components/common/Pagination'
import { SearchBox } from '@/components/common/SearchBox'
import { CustomerDialog } from '@/components/customer/CustomerDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCustomers, useUpdateCustomer } from '@/hooks/useCustomers'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'
import type { Customer } from '@/types/customer'
import { CustomerOrdersDialog } from './CustomerOrdersDialog'

type RowDialog = 'orders' | 'edit' | 'remove'
type OpenDialog = { kind: 'add'; searched?: string } | { kind: RowDialog; customer: Customer }

export function CustomersPage() {
  const [search, setSearch] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [page, setPage] = useState(0)
  const [dialog, setDialog] = useState<OpenDialog>()

  const wanted = search.trim()
  const customers = useCustomers({ search: useDebouncedValue(wanted), includeInactive, page })
  const updateCustomer = useUpdateCustomer()
  const close = () => setDialog(undefined)

  // Removing the last customer on the last page leaves that page empty.
  if (customers.data && !customers.isPlaceholderData && page > 0 && page >= customers.data.totalPages) {
    setPage(Math.max(0, customers.data.totalPages - 1))
  }

  /** A new filter starts again from the first page. */
  function filter(change: () => void) {
    change()
    setPage(0)
  }

  async function remove(customer: Customer) {
    await updateCustomer.mutateAsync({ ...customer, active: false })
    close()
    toast.success(`${customer.name} was removed.`)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <Button onClick={() => setDialog({ kind: 'add' })}>Add customer</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox
          label="Search by name or phone"
          value={search}
          onChange={(value) => filter(() => setSearch(value))}
        />
        <Label className="min-h-11 gap-3">
          <Switch
            checked={includeInactive}
            onCheckedChange={(checked) => filter(() => setIncludeInactive(checked))}
          />
          Show removed
        </Label>
      </div>

      {customers.isPending && <ListLoading label="Loading customers…" />}
      {customers.isError && <LoadError error={customers.error} onRetry={() => customers.refetch()} />}
      {customers.data?.content.length === 0 &&
        (wanted ? (
          <EmptyState
            icon={Contact}
            title="No customers found"
            action={
              <Button variant="outline" onClick={() => setDialog({ kind: 'add', searched: wanted })}>
                Add “{wanted}”
              </Button>
            }
          >
            Check the name or number, or add a new customer.
          </EmptyState>
        ) : (
          <EmptyState icon={Contact} title="No customers yet">
            Add regular customers to see their past orders. Orders do not need a customer.
          </EmptyState>
        ))}
      {customers.data && customers.data.content.length > 0 && (
        <div
          aria-busy={customers.isPlaceholderData}
          className={cn('space-y-4 transition-opacity', customers.isPlaceholderData && 'opacity-60')}
        >
          <Table className="fold-rows">
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Contact details</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.data.content.map((customer) => (
                <CustomerRow
                  key={customer.id}
                  customer={customer}
                  onOpen={(kind) => setDialog({ kind, customer })}
                />
              ))}
            </TableBody>
          </Table>
          <Pagination page={customers.data} noun="customers" onChange={setPage} />
        </div>
      )}

      {dialog?.kind === 'add' && (
        <CustomerDialog
          searched={dialog.searched}
          onClose={close}
          onSaved={({ name }) => {
            toast.success(`${name} was added.`)
            close()
          }}
        />
      )}
      {dialog?.kind === 'edit' && (
        <CustomerDialog
          customer={dialog.customer}
          onClose={close}
          onSaved={({ name }) => {
            toast.success(`${name} was saved.`)
            close()
          }}
        />
      )}
      {dialog?.kind === 'orders' && <CustomerOrdersDialog customer={dialog.customer} onClose={close} />}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title={`Remove ${dialog.customer.name}?`}
          description="They can no longer be chosen for an order. Past orders keep them, and you can restore them later."
          confirmLabel="Remove"
          pendingLabel="Removing…"
          onConfirm={() => remove(dialog.customer)}
          onClose={close}
        />
      )}
    </section>
  )
}

type CustomerRowProps = { customer: Customer; onOpen: (kind: RowDialog) => void }

function CustomerRow({ customer, onOpen }: CustomerRowProps) {
  const updateCustomer = useUpdateCustomer()

  function restore() {
    updateCustomer.mutate(
      { ...customer, active: true },
      {
        onSuccess: () => toast.success(`${customer.name} was restored.`),
        onError: (error) => toast.error(`${customer.name} was not restored. ${toApiError(error).message}`),
      },
    )
  }

  return (
    <TableRow className={customer.active ? undefined : 'text-muted-foreground'}>
      <TableCell className="min-w-40 py-3 whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-anywhere">{customer.name}</span>
          {!customer.active && <Badge variant="outline">Removed</Badge>}
        </div>
        {customer.notes && (
          <p className="line-clamp-2 max-w-prose wrap-anywhere text-muted-foreground">{customer.notes}</p>
        )}
      </TableCell>
      <TableCell className="tabular-nums">{formatPhone(customer.phone)}</TableCell>
      <TableCell className="min-w-40 whitespace-normal text-muted-foreground">
        {customer.email && <p className="wrap-anywhere">{customer.email}</p>}
        {customer.address && <p className="wrap-anywhere">{customer.address}</p>}
        {customer.tin && <p className="tabular-nums">TIN {customer.tin}</p>}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          {customer.active ? (
            <>
              <IconButton
                icon={ClipboardList}
                label={`Orders of ${customer.name}`}
                onClick={() => onOpen('orders')}
              />
              <IconButton icon={Pencil} label={`Edit ${customer.name}`} onClick={() => onOpen('edit')} />
              <IconButton icon={Trash2} label={`Remove ${customer.name}`} onClick={() => onOpen('remove')} />
            </>
          ) : (
            <Button
              variant="outline"
              aria-label={`Restore ${customer.name}`}
              disabled={updateCustomer.isPending}
              onClick={restore}
            >
              Restore
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}
