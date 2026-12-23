import { CircleX, History, Package, Pencil, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { IconButton } from '@/components/common/IconButton'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { SearchBox } from '@/components/common/SearchBox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useIngredients, useUpdateIngredient } from '@/hooks/useStock'
import { formatQuantity, formatUnitCost, isZero } from '@/lib/quantity'
import { cn } from '@/lib/utils'
import type { Ingredient } from '@/types/stock'
import { HistoryDialog } from './HistoryDialog'
import { IngredientDialog } from './IngredientDialog'
import { StockDialog } from './StockDialog'

type RowDialog = 'stock' | 'history' | 'edit' | 'remove'
type OpenDialog = { kind: 'add' } | { kind: RowDialog; ingredient: Ingredient }

export function StockPage() {
  const ingredients = useIngredients()
  const updateIngredient = useUpdateIngredient()
  const [search, setSearch] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)
  const [showRemoved, setShowRemoved] = useState(false)
  const [dialog, setDialog] = useState<OpenDialog>()
  const close = () => setDialog(undefined)

  const all = ingredients.data ?? []
  const lowCount = all.filter(isLow).length
  const wanted = search.trim().toLowerCase()
  const shown = all.filter(
    (ingredient) =>
      ingredient.name.toLowerCase().includes(wanted) &&
      (onlyLow ? isLow(ingredient) : ingredient.active || showRemoved),
  )

  async function remove(ingredient: Ingredient) {
    await updateIngredient.mutateAsync({ ...ingredient, active: false })
    close()
    toast.success(`${ingredient.name} was removed.`)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Stock</h1>
        <Button onClick={() => setDialog({ kind: 'add' })}>Add ingredient</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox label="Search stock" value={search} onChange={setSearch} />
        <Button
          variant="outline"
          aria-pressed={onlyLow}
          className={cn(onlyLow && 'border-primary bg-primary/10 hover:bg-primary/15')}
          onClick={() => setOnlyLow(!onlyLow)}
        >
          Low stock{' '}
          <Badge variant={lowCount > 0 ? 'warning' : 'secondary'}>{lowCount}</Badge>
        </Button>
        <Label className="min-h-11 gap-3">
          <Switch checked={showRemoved} disabled={onlyLow} onCheckedChange={setShowRemoved} />
          Show removed
        </Label>
      </div>

      {ingredients.isPending && <ListLoading label="Loading ingredients…" />}
      {ingredients.isError && <LoadError error={ingredients.error} onRetry={() => ingredients.refetch()} />}
      {ingredients.data && shown.length === 0 && (
        <EmptyState icon={Package} title={emptyTitle()}>
          {wanted
            ? 'Try a different name.'
            : onlyLow
              ? 'Every ingredient is above its low stock level.'
              : 'Add the ingredients your recipes use, then record a delivery for what you have now.'}
        </EmptyState>
      )}
      {shown.length > 0 && (
        <Table className="fold-rows">
          <TableHeader>
            <TableRow>
              <TableHead>Ingredient</TableHead>
              <TableHead className="text-right">In stock</TableHead>
              <TableHead className="text-right">Average cost</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((ingredient) => (
              <IngredientRow
                key={ingredient.id}
                ingredient={ingredient}
                onOpen={(kind) => setDialog({ kind, ingredient })}
              />
            ))}
          </TableBody>
        </Table>
      )}

      {dialog?.kind === 'add' && (
        <IngredientDialog
          onClose={close}
          onSaved={(ingredient) => {
            toast.success(`${ingredient.name} was added.`)
            setDialog({ kind: 'stock', ingredient })
          }}
        />
      )}
      {dialog?.kind === 'edit' && (
        <IngredientDialog
          ingredient={dialog.ingredient}
          onClose={close}
          onSaved={(ingredient) => {
            toast.success(`${ingredient.name} was saved.`)
            close()
          }}
        />
      )}
      {dialog?.kind === 'stock' && (
        <StockDialog
          // The list may have loaded a newer quantity since the dialog was opened.
          ingredient={all.find(({ id }) => id === dialog.ingredient.id) ?? dialog.ingredient}
          onClose={close}
        />
      )}
      {dialog?.kind === 'history' && <HistoryDialog ingredient={dialog.ingredient} onClose={close} />}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title={`Remove ${dialog.ingredient.name}?`}
          description="Recipes can no longer use it. Its stock history is kept, and you can restore it later."
          confirmLabel="Remove"
          pendingLabel="Removing…"
          onConfirm={() => remove(dialog.ingredient)}
          onClose={close}
        />
      )}
    </section>
  )

  function emptyTitle() {
    if (wanted) {
      return 'No ingredients found'
    }
    return onlyLow ? 'Nothing is low' : 'No ingredients yet'
  }
}

function isLow({ active, low }: Ingredient) {
  return active && low
}

function StockBadge({ ingredient }: { ingredient: Ingredient }) {
  if (!ingredient.active) {
    return <Badge variant="outline">Removed</Badge>
  }
  if (!ingredient.low) {
    return null
  }
  return isZero(ingredient.quantity) ? (
    <Badge variant="critical">
      <CircleX aria-hidden="true" />
      Out of stock
    </Badge>
  ) : (
    <Badge variant="warning">
      <TriangleAlert aria-hidden="true" />
      Low stock
    </Badge>
  )
}

type IngredientRowProps = { ingredient: Ingredient; onOpen: (kind: RowDialog) => void }

function IngredientRow({ ingredient, onOpen }: IngredientRowProps) {
  const updateIngredient = useUpdateIngredient()
  const { name, unit, quantity, lowStockLevel, averageUnitCost, active } = ingredient
  const { cost, per } = formatUnitCost(averageUnitCost, unit)

  function restore() {
    updateIngredient.mutate(
      { ...ingredient, active: true },
      {
        onSuccess: () => toast.success(`${name} was restored.`),
        onError: (error) => toast.error(`${name} was not restored. ${toApiError(error).message}`),
      },
    )
  }

  return (
    <TableRow className={cn(!active && 'text-muted-foreground', isLow(ingredient) && 'bg-warning/30 hover:bg-warning/50')}>
      <TableCell className="min-w-40 py-3 whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-anywhere">{name}</span>
          <StockBadge ingredient={ingredient} />
        </div>
      </TableCell>
      <TableCell data-label="In stock" className="text-right tabular-nums">
        <span className="font-medium">{formatQuantity(quantity, unit)}</span>
        <p className="text-muted-foreground">Low at {formatQuantity(lowStockLevel, unit)}</p>
      </TableCell>
      <TableCell data-label="Average cost" className="text-right tabular-nums">
        {isZero(averageUnitCost) ? (
          'Not known yet'
        ) : (
          <>
            {cost} <p className="text-muted-foreground">{per}</p>
          </>
        )}
      </TableCell>
      <TableCell>
        <div className="flex justify-end">
          {active && (
            <Button variant="outline" aria-label={`Update stock of ${name}`} onClick={() => onOpen('stock')}>
              Update
            </Button>
          )}
          <IconButton icon={History} label={`Stock history of ${name}`} onClick={() => onOpen('history')} />
          {active ? (
            <>
              <IconButton icon={Pencil} label={`Edit ${name}`} onClick={() => onOpen('edit')} />
              <IconButton icon={Trash2} label={`Remove ${name}`} onClick={() => onOpen('remove')} />
            </>
          ) : (
            <Button
              variant="outline"
              aria-label={`Restore ${name}`}
              disabled={updateIngredient.isPending}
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
