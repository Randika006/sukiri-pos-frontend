import { Eye, Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { IconButton } from '@/components/common/IconButton'
import { LoadError } from '@/components/common/ListStates'
import { isPrinting, useKots, useReprintKot } from '@/hooks/useKots'
import type { Kot, KotType } from '@/types/kot'

const typeNames: Record<KotType, string> = { NEW: 'First', ADDITIONAL: 'Additional', CANCELLED: 'Cancellation' }

const formatTicketNumber = (id: number) => String(id).padStart(4, '0')

/** The tickets sent to the kitchen for one order. Shows nothing until there is one. */
export function KitchenTickets({ orderId }: { orderId: number }) {
  const kots = useKots(orderId)
  const [previewId, setPreviewId] = useState<number>()
  const preview = kots.data?.find(({ id }) => id === previewId)

  if (kots.isError) {
    return <LoadError error={kots.error} onRetry={() => kots.refetch()} />
  }
  if (!kots.data?.length) {
    return null
  }
  return (
    <section aria-label="Kitchen tickets" className="space-y-2">
      <h2 className="font-semibold">Kitchen tickets</h2>
      <ul className="space-y-2">
        {kots.data.map((kot) => (
          <TicketRow key={kot.id} kot={kot} onPreview={() => setPreviewId(kot.id)} />
        ))}
      </ul>
      {preview && (
        <AppDialog
          title={`Ticket ${formatTicketNumber(preview.id)}`}
          description="Exactly as it prints. Looking at it does not print it."
          onClose={() => setPreviewId(undefined)}
          className="sm:max-w-lg"
        >
          <pre className="overflow-x-auto rounded-lg border bg-white p-4 font-mono text-xs leading-relaxed text-black">
            {preview.lastPrint.content}
          </pre>
        </AppDialog>
      )}
    </section>
  )
}

function TicketRow({ kot, onPreview }: { kot: Kot; onPreview: () => void }) {
  const reprint = useReprintKot()
  const number = formatTicketNumber(kot.id)
  const printing = isPrinting(kot)
  const failed = kot.lastPrint.status === 'FAILED'

  function printAgain() {
    reprint.mutate(kot.id, {
      onError: (error) => toast.error(`Ticket ${number} was not sent to the printer. ${toApiError(error).message}`),
    })
  }

  return (
    <li className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 text-sm">
          <p className="font-medium">
            {typeNames[kot.type]} ticket {number}
          </p>
          <p role="status" className="text-muted-foreground">
            {printing ? 'Printing…' : failed ? 'Not confirmed' : 'Printed'}
          </p>
        </div>
        <div className="flex shrink-0">
          <IconButton icon={Eye} label={`Preview ticket ${number}`} onClick={onPreview} />
          <IconButton
            icon={Printer}
            label={`Reprint ticket ${number}`}
            disabled={printing || reprint.isPending}
            onClick={printAgain}
          />
        </div>
      </div>
      {failed && (
        <ErrorMessage>
          {`${kot.lastPrint.error ?? 'The printer did not confirm this ticket.'} Check whether ticket ${number} came out in the kitchen. If not, reprint it.`}
        </ErrorMessage>
      )}
    </li>
  )
}
