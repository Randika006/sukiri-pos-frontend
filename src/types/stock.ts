export type Unit = 'GRAM' | 'MILLILITRE' | 'PIECE'

export type Ingredient = {
  id: number
  name: string
  unit: Unit
  /** Up to 3 decimals, such as "1500.000" */
  quantity: string
  lowStockLevel: string
  low: boolean
  /** Rupees for one gram, millilitre or piece, with 6 decimals */
  averageUnitCost: string
  active: boolean
  version: number
}

export type MovementType = 'RECEIVED' | 'KOT_USAGE' | 'WASTAGE' | 'ADJUSTMENT'

export type StockMovement = {
  id: number
  ingredientId: number
  type: MovementType
  /** Negative when stock went down */
  quantityChange: string
  quantityAfter: string
  unitCost: string
  reason: string | null
  createdBy: string | null
  createdAt: string
  delivery: { costBeforeVat: string; vatPaid: string; vatReclaimable: boolean } | null
}
