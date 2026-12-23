import { Utensils } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { SearchBox } from '@/components/common/SearchBox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useMenu } from '@/hooks/useMenu'
import { photoUrl } from '@/lib/photo'
import { cn } from '@/lib/utils'
import type { Item } from '@/types/menu'

/** Everything on sale, as large buttons. Each tap adds one. */
export function Menu({ onChoose }: { onChoose: (item: Item) => void }) {
  const menu = useMenu()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number>()

  if (menu.isLoadingError) {
    return <LoadError error={menu.error} onRetry={() => menu.refetch()} />
  }
  if (!menu.data) {
    return <ListLoading label="Loading the menu…" />
  }
  const { categories, items } = menu.data
  const wanted = search.trim().toLowerCase()
  const shown = items.filter(
    (item) =>
      item.name.toLowerCase().includes(wanted) && (categoryId === undefined || item.categoryId === categoryId),
  )
  const filters = [{ id: undefined, name: 'All' }, ...categories]

  return (
    <section aria-label="Menu" className="flex min-h-0 min-w-0 flex-col gap-4">
      <SearchBox label="Search the menu" value={search} onChange={setSearch} />
      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        {filters.map(({ id, name }) => (
          <Button
            key={id ?? 'all'}
            variant={id === categoryId ? 'default' : 'outline'}
            aria-pressed={id === categoryId}
            onClick={() => setCategoryId(id)}
          >
            {name}
          </Button>
        ))}
      </div>
      {/* On tills only this part scrolls. The padding leaves room for the focus ring. */}
      <div className="min-h-0 till:-m-1 till:overflow-y-auto till:p-1">
        {shown.length === 0 && (
          <EmptyState icon={Utensils} title={items.length === 0 ? 'The menu is empty' : 'No items found'}>
            {items.length === 0
              ? 'An admin can add items and their recipes on the Items screen.'
              : 'Try a different name or category.'}
          </EmptyState>
        )}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3">
          {shown.map((item) => (
            <li key={item.id}>
              <MenuButton item={item} onChoose={() => onChoose(item)} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function MenuButton({ item, onChoose }: { item: Item; onChoose: () => void }) {
  const problem = !item.available ? 'Sold out' : !item.hasRecipe ? 'No recipe yet' : undefined
  return (
    <button
      type="button"
      disabled={problem !== undefined}
      onClick={onChoose}
      className={cn(
        'flex h-full min-h-24 w-full flex-col overflow-hidden rounded-xl border bg-card text-left outline-none',
        'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
        problem ? 'bg-muted text-muted-foreground' : 'hover:border-primary active:bg-primary/10',
      )}
    >
      {item.imageId && (
        // The name is beside it, so screen readers skip it.
        <img
          src={photoUrl(item.imageId)}
          alt=""
          loading="lazy"
          className={cn('aspect-4/3 w-full object-cover', problem && 'opacity-50 grayscale')}
        />
      )}
      <span className="flex flex-1 flex-col justify-between gap-2 p-3">
        <span className="line-clamp-3 font-medium wrap-anywhere">{item.name}</span>{' '}
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {problem ?? <Money amount={item.price} />}
          {/* Only a warning: the kitchen may just have received some. */}
          {!problem && !item.inStock && <Badge variant="warning">Out of stock</Badge>}
        </span>
      </span>
    </button>
  )
}
