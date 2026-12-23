import type { PageOf } from '@/types/api'
import type { Ingredient, StockMovement } from '@/types/stock'
import { apiClient } from './client'

export type IngredientDetails = Pick<Ingredient, 'name' | 'unit' | 'lowStockLevel'>

/**
 * `requestKey` identifies one stock change. Sending the same key again never changes stock twice.
 */
export type StockChange = { requestKey: string } & (
  | {
      kind: 'deliveries'
      quantity: string
      costBeforeVat: string
      vatPaid: string
      vatReclaimable: boolean
    }
  | { kind: 'wastage'; quantity: string; reason: string }
  | { kind: 'adjustments'; quantityChange: string; reason: string }
)

const LARGEST_PAGE = 100

/** All ingredients, however many pages there are. A kitchen has few enough to show and filter at once. */
export async function listIngredients(): Promise<Ingredient[]> {
  const all: Ingredient[] = []
  for (let page = 0, pages = 1; page < pages; page++) {
    const params = { includeInactive: true, page, size: LARGEST_PAGE }
    const { data } = await apiClient.get<PageOf<Ingredient>>('/ingredients', { params })
    all.push(...data.content)
    pages = data.totalPages
  }
  return all
}

export async function createIngredient(ingredient: IngredientDetails): Promise<Ingredient> {
  return (await apiClient.post<Ingredient>('/ingredients', ingredient)).data
}

export async function updateIngredient(ingredient: Ingredient): Promise<Ingredient> {
  const { id, name, unit, lowStockLevel, active, version } = ingredient
  const changes = { name, unit, lowStockLevel, active, version }
  return (await apiClient.put<Ingredient>(`/ingredients/${id}`, changes)).data
}

export async function changeStock(ingredientId: number, { kind, ...change }: StockChange): Promise<StockMovement> {
  return (await apiClient.post<StockMovement>(`/ingredients/${ingredientId}/${kind}`, change)).data
}

export async function listMovements(ingredientId: number, page: number): Promise<PageOf<StockMovement>> {
  const params = { page }
  return (await apiClient.get<PageOf<StockMovement>>(`/ingredients/${ingredientId}/movements`, { params })).data
}
