import type { Unit } from './stock'

export type Category = {
  id: number
  name: string
  sortOrder: number
  active: boolean
  version: number
}

export type Item = {
  id: number
  name: string
  categoryId: number
  categoryName: string
  /** Money, such as "1200.00" */
  price: string
  description: string | null
  /** False while the item is sold out */
  available: boolean
  /** False once the item is removed from the menu */
  active: boolean
  /** An item without a recipe cannot be sold. */
  hasRecipe: boolean
  /** False when an ingredient is too low for even one serving */
  inStock: boolean
  /** Null when it has no photo */
  imageId: string | null
  version: number
}

export type RecipeLine = {
  ingredientId: number
  ingredientName: string
  unit: Unit
  quantity: string
  averageUnitCost: string
}

/** The estimates are null when there is no recipe. */
export type Recipe = {
  itemId: number
  itemName: string
  version: number
  price: string
  /** The price without any service charge or VAT it includes */
  revenue: string
  lines: RecipeLine[]
  estimatedFoodCost: string | null
  estimatedProfit: string | null
  estimatedMarginPercent: string | null
}
