import type { PageOf } from '@/types/api'
import type { Category, Item, Recipe } from '@/types/menu'
import { apiClient } from './client'

export type ItemSearch = {
  search: string
  categoryId?: number
  includeInactive: boolean
  page: number
}

export type ItemDetails = {
  name: string
  categoryId: number
  price: string
  description: string
}

export type RecipeChanges = {
  version: number
  lines: { ingredientId: number; quantity: string }[]
}

export async function listCategories(includeInactive: boolean): Promise<Category[]> {
  return (await apiClient.get<Category[]>('/categories', { params: { includeInactive } })).data
}

export async function createCategory(category: Pick<Category, 'name' | 'sortOrder'>): Promise<Category> {
  return (await apiClient.post<Category>('/categories', category)).data
}

export async function updateCategory({ id, ...changes }: Category): Promise<Category> {
  return (await apiClient.put<Category>(`/categories/${id}`, changes)).data
}

export async function searchItems(params: ItemSearch): Promise<PageOf<Item>> {
  return (await apiClient.get<PageOf<Item>>('/items', { params })).data
}

const LARGEST_PAGE = 100

/** Every active item, however many pages there are. A menu is small enough to show and filter at once. */
export async function listMenuItems(): Promise<Item[]> {
  const all: Item[] = []
  for (let page = 0, pages = 1; page < pages; page++) {
    const { data } = await apiClient.get<PageOf<Item>>('/items', { params: { page, size: LARGEST_PAGE } })
    all.push(...data.content)
    pages = data.totalPages
  }
  return all
}

export async function createItem(item: ItemDetails): Promise<Item> {
  return (await apiClient.post<Item>('/items', item)).data
}

export async function updateItem(item: Item): Promise<Item> {
  const { id, name, categoryId, price, description, available, active, version } = item
  const changes = { name, categoryId, price, description, available, active, version }
  return (await apiClient.put<Item>(`/items/${id}`, changes)).data
}

export async function setItemAvailable(id: number, available: boolean): Promise<Item> {
  return (await apiClient.patch<Item>(`/items/${id}/availability`, { available })).data
}

export async function replacePhoto(id: number, photo: Blob): Promise<Item> {
  const form = new FormData()
  form.append('image', photo, 'photo.jpg')
  return (await apiClient.put<Item>(`/items/${id}/image`, form)).data
}

export async function removePhoto(id: number): Promise<Item> {
  return (await apiClient.delete<Item>(`/items/${id}/image`)).data
}

export async function getRecipe(itemId: number): Promise<Recipe> {
  return (await apiClient.get<Recipe>(`/items/${itemId}/recipe`)).data
}

export async function replaceRecipe(itemId: number, recipe: RecipeChanges): Promise<Recipe> {
  return (await apiClient.put<Recipe>(`/items/${itemId}/recipe`, recipe)).data
}
