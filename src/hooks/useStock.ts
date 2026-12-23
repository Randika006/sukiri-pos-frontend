import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as api from '@/api/stock'
import { useSave } from './useSave'

export const ingredientsKey = ['ingredients']
const movementsKey = ['movements']

export function useIngredients() {
  return useQuery({ queryKey: ingredientsKey, queryFn: api.listIngredients })
}

export function useMovements(ingredientId: number, page: number) {
  return useQuery({
    queryKey: [...movementsKey, ingredientId, page],
    queryFn: () => api.listMovements(ingredientId, page),
    placeholderData: keepPreviousData,
  })
}

export function useCreateIngredient() {
  return useSave(api.createIngredient, ingredientsKey)
}

export function useUpdateIngredient() {
  return useSave(api.updateIngredient, ingredientsKey)
}

export function useChangeStock(ingredientId: number) {
  return useSave((change: api.StockChange) => api.changeStock(ingredientId, change), ingredientsKey, movementsKey)
}
