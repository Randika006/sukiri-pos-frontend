import { useState } from 'react'
import { LoadError } from '@/components/common/ListStates'
import { PrintRow } from '@/components/common/PrintRow'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/hooks/useSettings'
import { usePrintTaxInvoice, useTaxInvoice } from '@/hooks/useTaxInvoices'
import { isZero } from '@/lib/quantity'
import type { Order } from '@/types/order'
import { TaxInvoiceDialog } from './TaxInvoiceDialog'

/** The tax invoice of a paid order, or a way to issue one when the buyer asks for it */
export function TaxInvoiceSection({ order }: { order: Order }) {
  const invoice = useTaxInvoice(order.id)
  const vatRegistered = useSettings().data?.vatRegistered
  const print = usePrintTaxInvoice(order.id)
  const [issuing, setIssuing] = useState(false)

  if (invoice.isLoadingError) {
    return <LoadError error={invoice.error} onRetry={() => invoice.refetch()} />
  }
  if (invoice.data) {
    const { number, buyerName, buyerTin, cancelledAt, lastPrint } = invoice.data
    return (
      <section aria-label="Tax invoice" className="space-y-2">
        <h2 className="font-semibold">Tax invoice</h2>
        <p className="text-sm wrap-anywhere">
          For {buyerName}
          {buyerTin && `, TIN ${buyerTin}`}
        </p>
        {cancelledAt && (
          <p className="rounded-lg bg-muted p-3 text-sm font-medium">
            Cancelled, because the order was voided. Take the original back from the buyer.
          </p>
        )}
        <PrintRow
          title={number}
          name={`tax invoice ${number}`}
          place="at the bill printer"
          job={lastPrint}
          onReprint={() => print.mutateAsync(undefined)}
        />
      </section>
    )
  }
  if (invoice.isPending || order.status !== 'PAID' || !vatRegistered || isZero(order.vatRate)) {
    return null
  }
  return (
    <div>
      <Button variant="outline" onClick={() => setIssuing(true)}>
        Issue tax invoice
      </Button>
      {issuing && <TaxInvoiceDialog order={order} onClose={() => setIssuing(false)} />}
    </div>
  )
}
