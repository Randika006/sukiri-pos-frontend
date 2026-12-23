import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, SelectField, TextareaField } from '@/components/common/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCreateItem, useUpdateItem } from '@/hooks/useMenu'
import type { Category, Item } from '@/types/menu'
import { itemSchema } from '@/validation/menu'

type ItemDialogProps = {
  /** Left out when adding an item */
  item?: Item
  /** Categories to choose from */
  categories: Category[]
  /** Chosen at first when adding an item */
  categoryId?: string
  onClose: () => void
  onSaved: (item: Item) => void
}

export function ItemDialog({ item, categories, categoryId = '', onClose, onSaved }: ItemDialogProps) {
  const createItem = useCreateItem()
  const updateItem = useUpdateItem()

  return (
    <AppDialog
      title={item ? `Edit ${item.name}` : 'Add item'}
      description={
        item ? 'Orders already taken keep the old name and price.' : 'You add its recipe in the next step.'
      }
      onClose={onClose}
    >
      <DialogForm
        initialValues={{
          name: item?.name ?? '',
          categoryId: item ? String(item.categoryId) : categoryId,
          price: item?.price ?? '',
          description: item?.description ?? '',
        }}
        validationSchema={itemSchema}
        submitLabel={item ? 'Save' : 'Add item'}
        onCancel={onClose}
        onSubmit={async (values) => {
          const details = {
            name: values.name.trim(),
            categoryId: Number(values.categoryId),
            price: values.price.trim(),
            description: values.description.trim(),
          }
          onSaved(
            item
              ? await updateItem.mutateAsync({ ...item, ...details })
              : await createItem.mutateAsync(details),
          )
        }}
      >
        <FormField name="name" label="Name" autoComplete="off" />
        <SelectField name="categoryId" label="Category">
          <NativeSelectOption value="">Choose a category</NativeSelectOption>
          {categories.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </SelectField>
        <FormField name="price" label="Price" prefix="Rs." inputMode="decimal" autoComplete="off" />
        <TextareaField name="description" label="Description (optional)" rows={2} />
      </DialogForm>
    </AppDialog>
  )
}
