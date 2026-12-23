import { Camera, ChefHat, Pencil, Trash2, Utensils } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { IconButton } from '@/components/common/IconButton'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { Pagination } from '@/components/common/Pagination'
import { SearchBox } from '@/components/common/SearchBox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useCategories, useItems, useSetItemAvailable, useUpdateItem } from '@/hooks/useMenu'
import { photoUrl } from '@/lib/photo'
import { cn } from '@/lib/utils'
import type { Item } from '@/types/menu'
import { CategoriesDialog } from './CategoriesDialog'
import { ItemDialog } from './ItemDialog'
import { PhotoDialog } from './PhotoDialog'
import { RecipeDialog } from './RecipeDialog'

type OpenDialog =
  | { kind: 'categories' }
  | { kind: 'add' }
  | { kind: 'edit' | 'recipe' | 'photo' | 'remove'; item: Item }

export function ItemsPage() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [page, setPage] = useState(0)
  const [dialog, setDialog] = useState<OpenDialog>()

  const categories = useCategories()
  const activeCategories = (categories.data ?? []).filter(({ active }) => active)
  const items = useItems({
    search: useDebouncedValue(search.trim()),
    categoryId: categoryId ? Number(categoryId) : undefined,
    includeInactive,
    page,
  })
  const updateItem = useUpdateItem()

  // Removing the last item on the last page leaves that page empty.
  if (items.data && !items.isPlaceholderData && page > 0 && page >= items.data.totalPages) {
    setPage(Math.max(0, items.data.totalPages - 1))
  }

  const filtered = search.trim() !== '' || categoryId !== ''
  const close = () => setDialog(undefined)

  /** A new filter starts again from the first page. */
  function filter(change: () => void) {
    change()
    setPage(0)
  }

  async function remove(item: Item) {
    await updateItem.mutateAsync({ ...item, active: false })
    close()
    toast.success(`${item.name} was removed from the menu.`)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Items</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setDialog({ kind: 'categories' })}>
            Categories
          </Button>
          <Button disabled={activeCategories.length === 0} onClick={() => setDialog({ kind: 'add' })}>
            Add item
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox label="Search items" value={search} onChange={(value) => filter(() => setSearch(value))} />
        <NativeSelect
          aria-label="Category"
          value={categoryId}
          onChange={(event) => filter(() => setCategoryId(event.target.value))}
        >
          <NativeSelectOption value="">All categories</NativeSelectOption>
          {activeCategories.map(({ id, name }) => (
            <NativeSelectOption key={id} value={id}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Label className="min-h-11 gap-3">
          <Switch
            checked={includeInactive}
            onCheckedChange={(checked) => filter(() => setIncludeInactive(checked))}
          />
          Show removed
        </Label>
      </div>

      {categories.isError && <LoadError error={categories.error} onRetry={() => categories.refetch()} />}
      {items.isPending && <ListLoading label="Loading items…" />}
      {items.isError && <LoadError error={items.error} onRetry={() => items.refetch()} />}
      {items.data?.content.length === 0 &&
        (filtered ? (
          <EmptyState icon={Utensils} title="No items found">
            Try a different name or category.
          </EmptyState>
        ) : categories.isSuccess && activeCategories.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title="Start with a category"
            action={<Button onClick={() => setDialog({ kind: 'categories' })}>Add a category</Button>}
          >
            Every item belongs to a category, such as Kottu, Fried rice or Drinks.
          </EmptyState>
        ) : (
          <EmptyState icon={Utensils} title="No items yet">
            Add what you sell, then add each item’s recipe so that it can be ordered.
          </EmptyState>
        ))}
      {items.data && items.data.content.length > 0 && (
        <div
          aria-busy={items.isPlaceholderData}
          className={cn('space-y-4 transition-opacity', items.isPlaceholderData && 'opacity-60')}
        >
          <Table className="fold-rows">
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>On sale</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.data.content.map((item) => (
                <ItemRow key={item.id} item={item} onOpen={(kind) => setDialog({ kind, item })} />
              ))}
            </TableBody>
          </Table>
          <Pagination page={items.data} noun="items" onChange={setPage} />
        </div>
      )}

      {dialog?.kind === 'categories' && <CategoriesDialog onClose={close} />}
      {dialog?.kind === 'add' && (
        <ItemDialog
          categories={activeCategories}
          categoryId={categoryId}
          onClose={close}
          onSaved={(item) => {
            toast.success(`${item.name} was added.`)
            setDialog({ kind: 'recipe', item })
          }}
        />
      )}
      {dialog?.kind === 'edit' && (
        <ItemDialog
          item={dialog.item}
          categories={activeCategories}
          onClose={close}
          onSaved={(item) => {
            toast.success(`${item.name} was saved.`)
            close()
          }}
        />
      )}
      {dialog?.kind === 'recipe' && <RecipeDialog item={dialog.item} onClose={close} />}
      {dialog?.kind === 'photo' && <PhotoDialog item={dialog.item} onClose={close} />}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title={`Remove ${dialog.item.name}?`}
          description="It can no longer be ordered. Past orders and reports keep it, and you can restore it later."
          confirmLabel="Remove"
          pendingLabel="Removing…"
          onConfirm={() => remove(dialog.item)}
          onClose={close}
        />
      )}
    </section>
  )
}

type ItemRowProps = {
  item: Item
  onOpen: (kind: 'edit' | 'recipe' | 'photo' | 'remove') => void
}

function ItemRow({ item, onOpen }: ItemRowProps) {
  const setAvailable = useSetItemAvailable()
  const updateItem = useUpdateItem()

  function changeAvailable(available: boolean) {
    setAvailable.mutate(
      { id: item.id, available },
      {
        onSuccess: () => toast.success(available ? `${item.name} is on sale again.` : `${item.name} is sold out.`),
        onError: (error) => toast.error(`${item.name} was not changed. ${toApiError(error).message}`),
      },
    )
  }

  function restore() {
    updateItem.mutate(
      { ...item, active: true },
      {
        onSuccess: () => toast.success(`${item.name} is back on the menu.`),
        onError: (error) => toast.error(`${item.name} was not restored. ${toApiError(error).message}`),
      },
    )
  }

  return (
    <TableRow className={item.active ? undefined : 'text-muted-foreground'}>
      <TableCell className="min-w-48 py-3 whitespace-normal">
        <div className="flex items-center gap-3">
          {item.imageId && (
            <img src={photoUrl(item.imageId)} alt="" loading="lazy" className="size-14 shrink-0 rounded-md object-cover" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium wrap-anywhere">{item.name}</span>
              {!item.active && <Badge variant="outline">Removed</Badge>}
              {item.active && !item.hasRecipe && (
                <Badge variant="warning" title="An item needs a recipe before it can be sold.">
                  No recipe
                </Badge>
              )}
              {item.active && !item.available && <Badge variant="secondary">Sold out</Badge>}
              {item.active && item.available && !item.inStock && <Badge variant="warning">Out of stock</Badge>}
            </div>
            <p className="text-muted-foreground">{item.categoryName}</p>
            {item.description && <p className="line-clamp-2 max-w-prose wrap-anywhere text-muted-foreground">{item.description}</p>}
          </div>
        </div>
      </TableCell>
      <TableCell data-label="Price" className="text-right">
        <Money amount={item.price} />
      </TableCell>
      <TableCell data-label="On sale">
        {item.active && (
          <Switch
            aria-label={`${item.name} on sale`}
            checked={item.available}
            disabled={setAvailable.isPending}
            onCheckedChange={changeAvailable}
          />
        )}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          {item.active ? (
            <>
              <Button variant="outline" aria-label={`Recipe of ${item.name}`} onClick={() => onOpen('recipe')}>
                <ChefHat aria-hidden="true" />
                Recipe
              </Button>
              <IconButton icon={Camera} label={`Photo of ${item.name}`} onClick={() => onOpen('photo')} />
              <IconButton icon={Pencil} label={`Edit ${item.name}`} onClick={() => onOpen('edit')} />
              <IconButton icon={Trash2} label={`Remove ${item.name}`} onClick={() => onOpen('remove')} />
            </>
          ) : (
            <Button
              variant="outline"
              aria-label={`Restore ${item.name}`}
              disabled={updateItem.isPending}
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
