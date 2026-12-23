import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as api from '@/api/menu'
import type { Category } from '@/types/menu'
import { useSave } from './useSave'

const categoriesKey = ['categories']
const itemsKey = ['items']
/** What can be ordered. It also changes when stock is used. */
export const menuKey = [...itemsKey, 'menu']
export const recipesKey = ['recipes']

export function useCategories() {
  return useQuery({ queryKey: categoriesKey, queryFn: () => api.listCategories(true) })
}

/** What can be ordered: active categories that have items, and their items */
export function useMenu() {
  return useQuery({
    queryKey: menuKey,
    // Another till may have sold the last portion.
    refetchInterval: 60_000,
    queryFn: async () => {
      const [categories, items] = await Promise.all([api.listCategories(false), api.listMenuItems()])
      return { categories: categories.filter(({ id }) => items.some((item) => item.categoryId === id)), items }
    },
  })
}

export function useItems(search: api.ItemSearch) {
  return useQuery({
    queryKey: [...itemsKey, search],
    queryFn: () => api.searchItems(search),
    placeholderData: keepPreviousData,
  })
}

/** Loaded afresh each time a recipe is opened, and left alone while it is being edited. */
export function useRecipe(itemId: number) {
  return useQuery({
    queryKey: [...recipesKey, itemId],
    queryFn: () => api.getRecipe(itemId),
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

export function useCreateItem() {
  return useSave(api.createItem, itemsKey)
}

export function useUpdateItem() {
  return useSave(api.updateItem, itemsKey)
}

export function useSetItemAvailable() {
  return useSave(({ id, available }: { id: number; available: boolean }) => api.setItemAvailable(id, available), itemsKey)
}

export function useReplacePhoto(itemId: number) {
  return useSave((photo: Blob) => api.replacePhoto(itemId, photo), itemsKey)
}

export function useRemovePhoto(itemId: number) {
  return useSave(() => api.removePhoto(itemId), itemsKey)
}

export function useReplaceRecipe(itemId: number) {
  return useSave((recipe: api.RecipeChanges) => api.replaceRecipe(itemId, recipe), itemsKey)
}

export function useCreateCategory() {
  return useSave(api.createCategory, categoriesKey)
}

export function useUpdateCategory() {
  return useSave(api.updateCategory, categoriesKey, itemsKey)
}

/** Saves the categories in the order given. */
export function useReorderCategories() {
  return useSave(async (categories: Category[]) => {
    for (const [sortOrder, category] of categories.entries()) {
      if (category.sortOrder !== sortOrder) {
        await api.updateCategory({ ...category, sortOrder })
      }
    }
  }, categoriesKey)
}
