import { Eye, Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { IconButton } from '@/components/common/IconButton'
import { PrintedText } from '@/components/common/PrintedText'
import { useOnePress } from '@/hooks/useOnePress'
import { isPrinting, type PrintJob } from '@/types/print'

type PrintRowProps = {
  title: string
  /** Used in button labels and messages, such as "ticket 0057" */
  name: string
  /** Where staff should look, such as "in the kitchen" */
  place: string
  job: PrintJob
  onReprint: () => Promise<unknown>
}

/** One printed document: whether it came out, a preview, and a reprint */
export function PrintRow({ title, name, place, job, onReprint }: PrintRowProps) {
  const [previewing, setPreviewing] = useState(false)
  const { busy, once } = useOnePress()
  const printing = isPrinting(job)
  const failed = job.status === 'FAILED'

  const reprint = () =>
    once(async () => {
      try {
        await onReprint()
        toast.success(`The ${name} was sent to the printer again.`)
      } catch (error) {
        toast.error(`The ${name} was not sent to the printer. ${toApiError(error).message}`)
      }
    })

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 text-sm">
          <p className="font-medium">{title}</p>
          <p role="status" className="text-muted-foreground">
            {printing ? 'Printing…' : failed ? 'Not confirmed' : 'Printed'}
          </p>
        </div>
        <div className="flex shrink-0">
          <IconButton icon={Eye} label={`Preview ${name}`} onClick={() => setPreviewing(true)} />
          <IconButton icon={Printer} label={`Reprint ${name}`} disabled={printing || busy} onClick={reprint} />
        </div>
      </div>
      {failed && (
        <ErrorMessage>
          {`${job.error ?? 'The printer did not confirm this.'} Check whether ${name} came out ${place}. If not, reprint it.`}
        </ErrorMessage>
      )}
      {previewing && (
        <AppDialog
          title={name.charAt(0).toUpperCase() + name.slice(1)}
          description="Exactly as it prints. Looking at it does not print it."
          onClose={() => setPreviewing(false)}
          className="sm:max-w-lg"
        >
          <PrintedText>{job.content}</PrintedText>
        </AppDialog>
      )}
    </div>
  )
}
