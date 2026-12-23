import { LoadError } from '@/components/common/ListStates'
import { PrintRow } from '@/components/common/PrintRow'
import { useKots, useReprintKot } from '@/hooks/useKots'
import type { KotType } from '@/types/kot'

const typeNames: Record<KotType, string> = { NEW: 'First', ADDITIONAL: 'Additional', CANCELLED: 'Cancellation' }

/** The tickets sent to the kitchen for one order. Shows nothing until there is one. */
export function KitchenTickets({ orderId }: { orderId: number }) {
  const kots = useKots(orderId)
  const reprint = useReprintKot()

  if (kots.isLoadingError) {
    return <LoadError error={kots.error} onRetry={() => kots.refetch()} />
  }
  if (!kots.data?.length) {
    return null
  }
  return (
    <section aria-label="Kitchen tickets" className="space-y-2">
      <h2 className="font-semibold">Kitchen tickets</h2>
      <ul className="space-y-2">
        {kots.data.map(({ id, type, lastPrint }) => {
          const name = `ticket ${String(id).padStart(4, '0')}`
          return (
            <li key={id}>
              <PrintRow
                title={`${typeNames[type]} ${name}`}
                name={name}
                place="in the kitchen"
                job={lastPrint}
                onReprint={() => reprint.mutateAsync(id)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
