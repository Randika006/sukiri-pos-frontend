import { Form, Formik } from 'formik'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField } from '@/components/common/FormField'
import { IconButton } from '@/components/common/IconButton'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Button } from '@/components/ui/button'
import { useDialogBusy } from '@/context/dialog-busy'
import { useCategories, useCreateCategory, useReorderCategories, useUpdateCategory } from '@/hooks/useMenu'
import { showFormError } from '@/lib/form-errors'
import type { Category } from '@/types/menu'
import { categorySchema } from '@/validation/menu'

export function CategoriesDialog({ onClose }: { onClose: () => void }) {
  const categories = useCategories()

  return (
    <AppDialog
      title="Categories"
      description="The order screen shows them in this order."
      onClose={onClose}
      className="sm:max-w-lg"
    >
      {categories.data ? (
        <CategoryList categories={categories.data} />
      ) : categories.isError ? (
        <LoadError error={categories.error} onRetry={() => categories.refetch()} />
      ) : (
        <ListLoading label="Loading categories…" rows={3} />
      )}
    </AppDialog>
  )
}

function CategoryList({ categories }: { categories: Category[] }) {
  const [renaming, setRenaming] = useState<number>()
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()
  const reorder = useReorderCategories()
  const active = categories.filter((category) => category.active)
  const removed = categories.filter((category) => !category.active)
  const busy = updateCategory.isPending || reorder.isPending
  useDialogBusy(busy || createCategory.isPending)

  function setActive(category: Category, wanted: boolean) {
    updateCategory.mutate(
      { ...category, active: wanted },
      {
        onSuccess: () => toast.success(`${category.name} was ${wanted ? 'restored' : 'removed'}.`),
        onError: (error) => toast.error(toApiError(error).message),
      },
    )
  }

  function move(from: number, to: number) {
    const ordered = [...active]
    ordered.splice(to, 0, ...ordered.splice(from, 1))
    reorder.mutate(ordered, { onError: (error) => toast.error(toApiError(error).message) })
  }

  return (
    <div className="min-w-0 space-y-4">
      {active.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {active.map((category, index) => (
            <li key={category.id} className="p-1 pl-3">
              {renaming === category.id ? (
                <div className="py-2 pr-2">
                  <CategoryForm
                    label="Name"
                    initialName={category.name}
                    submitLabel="Save"
                    onCancel={() => setRenaming(undefined)}
                    onSubmit={async (name) => {
                      await updateCategory.mutateAsync({ ...category, name })
                      setRenaming(undefined)
                      toast.success(`${name} was saved.`)
                    }}
                  />
                </div>
              ) : (
                <div className="flex items-center">
                  <span className="min-w-0 flex-1 font-medium break-words">{category.name}</span>
                  <IconButton
                    icon={ArrowUp}
                    label={`Move ${category.name} up`}
                    disabled={busy || index === 0}
                    onClick={() => move(index, index - 1)}
                  />
                  <IconButton
                    icon={ArrowDown}
                    label={`Move ${category.name} down`}
                    disabled={busy || index === active.length - 1}
                    onClick={() => move(index, index + 1)}
                  />
                  <IconButton
                    icon={Pencil}
                    label={`Rename ${category.name}`}
                    disabled={busy}
                    onClick={() => setRenaming(category.id)}
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Remove ${category.name}`}
                    disabled={busy}
                    onClick={() => setActive(category, false)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <CategoryForm
        label="New category"
        initialName=""
        submitLabel="Add"
        onSubmit={async (name) => {
          const sortOrder = Math.max(-1, ...active.map((category) => category.sortOrder)) + 1
          await createCategory.mutateAsync({ name, sortOrder })
          toast.success(`${name} was added.`)
        }}
      />

      {removed.length > 0 && (
        <section aria-labelledby="removed-categories" className="space-y-1">
          <h3 id="removed-categories" className="font-medium">
            Removed
          </h3>
          <ul>
            {removed.map((category) => (
              <li key={category.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 break-words text-muted-foreground">{category.name}</span>
                <Button
                  variant="ghost"
                  aria-label={`Restore ${category.name}`}
                  disabled={busy}
                  onClick={() => setActive(category, true)}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

type CategoryFormProps = {
  label: string
  initialName: string
  submitLabel: string
  onSubmit: (name: string) => Promise<void>
  onCancel?: () => void
}

function CategoryForm({ label, initialName, submitLabel, onSubmit, onCancel }: CategoryFormProps) {
  return (
    <Formik
      initialValues={{ name: initialName }}
      validationSchema={categorySchema}
      validateOnBlur={false}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined)
        try {
          await onSubmit(values.name.trim())
          helpers.resetForm()
        } catch (error) {
          showFormError(error, values, helpers)
        }
      }}
    >
      {({ isSubmitting, status, errors }) => (
        <Form noValidate className="space-y-2">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <FormField name="name" label={label} autoComplete="off" autoFocus={Boolean(onCancel)} />
            </div>
            {/* Lines up with the text box, below its label */}
            <div className="flex gap-2 pt-[1.375rem]">
              <Button type="submit" disabled={isSubmitting}>
                {submitLabel}
              </Button>
              {onCancel && (
                <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
          {/* An earlier refusal no longer matters once the name itself is wrong. */}
          <ErrorMessage>{errors.name ? undefined : status}</ErrorMessage>
        </Form>
      )}
    </Formik>
  )
}
