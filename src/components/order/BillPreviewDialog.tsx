import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { PrintedText } from '@/components/common/PrintedText'
import { useBillPreview } from '@/hooks/useBills'

/** A bill before it is printed (BILL-13) */
export function BillPreviewDialog({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const preview = useBillPreview(orderId)

  return (
    <AppDialog
      title="Bill"
      description="As it would print now. Looking at it does not print it."
      onClose={onClose}
      className="sm:max-w-lg"
    >
      {preview.data !== undefined ? (
        <PrintedText>{preview.data}</PrintedText>
      ) : preview.isError ? (
        <LoadError error={preview.error} onRetry={() => preview.refetch()} />
      ) : (
        <ListLoading label="Loading the bill…" rows={4} />
      )}
    </AppDialog>
  )
}
