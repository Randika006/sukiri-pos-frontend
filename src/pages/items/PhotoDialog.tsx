import { ImageOff } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { useRemovePhoto, useReplacePhoto } from '@/hooks/useMenu'
import { photoUrl, shrinkPhoto } from '@/lib/photo'
import type { Item } from '@/types/menu'

/** Shows the chosen photo before it is saved. */
export function PhotoDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [chosen, setChosen] = useState<{ photo: Blob; preview: string }>()
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string>()
  const replace = useReplacePhoto(item.id)
  const remove = useRemovePhoto(item.id)
  const saving = replace.isPending || remove.isPending
  const busy = opening || saving
  const shown = chosen?.preview ?? (item.imageId && photoUrl(item.imageId))

  useEffect(() => () => {
    if (chosen) {
      URL.revokeObjectURL(chosen.preview)
    }
  }, [chosen])

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Choosing the same file again must count as a change.
    event.target.value = ''
    if (!file) {
      return
    }
    setError(undefined)
    setOpening(true)
    try {
      const photo = await shrinkPhoto(file)
      setChosen({ photo, preview: URL.createObjectURL(photo) })
    } catch {
      setError('This file cannot be opened as a picture. Choose a photo, such as a JPEG or PNG.')
    } finally {
      setOpening(false)
    }
  }

  async function save(change: () => Promise<unknown>, done: string) {
    setError(undefined)
    try {
      await change()
      toast.success(done)
      onClose()
    } catch (failure) {
      const { message, problem } = toApiError(failure)
      setError(problem?.errors?.[0]?.message ?? message)
    }
  }

  return (
    <AppDialog
      title={`Photo of ${item.name}`}
      description="Cashiers see it on the order screen. It is optional."
      onClose={onClose}
      busy={saving}
    >
      {shown ? (
        <img
          src={shown}
          alt={chosen ? 'The photo you chose' : `${item.name} now`}
          className="aspect-4/3 w-full rounded-lg border object-cover"
        />
      ) : (
        <div className="flex aspect-4/3 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground">
          <ImageOff aria-hidden="true" className="size-8" />
          No photo yet
        </div>
      )}
      <input ref={input} type="file" accept="image/*" aria-label="Photo file" className="hidden" onChange={choose} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {opening ? 'Opening…' : shown ? 'Choose another photo' : 'Choose a photo'}
        </Button>
        {item.imageId && !chosen && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => save(() => remove.mutateAsync(undefined), `The photo of ${item.name} was removed.`)}
          >
            {remove.isPending ? 'Removing…' : 'Remove photo'}
          </Button>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={!chosen || busy}
          onClick={() => chosen && save(() => replace.mutateAsync(chosen.photo), `The photo of ${item.name} was saved.`)}
        >
          {replace.isPending ? 'Saving…' : 'Save photo'}
        </Button>
      </DialogFooter>
    </AppDialog>
  )
}
