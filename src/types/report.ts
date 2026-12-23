import type { ShiftSummary } from './shift'
import type { Unit } from './stock'

export type LowStock = {
  ingredientId: number
  name: string
  unit: Unit
  quantity: string
  lowStockLevel: string
  shortfall: string
}

export type ReportPeriod = 'DAY' | 'WEEK' | 'MONTH'

type Profit = {
  revenue: string
  foodCost: string
  grossProfit: string
  /** Null when revenue is zero */
  marginPercent: string | null
}

export type Slice = Profit & {
  date: string
  /** 0 to 23, or null when it is a whole day */
  hour: number | null
  orders: number
}

export type ItemSales = Profit & { itemId: number; name: string; quantity: number }

export type RevenueReport = {
  period: ReportPeriod
  from: string
  to: string
  /** The period is still in progress */
  toDate: boolean
  sales: Profit & {
    orders: number
    grossSales: string
    discounts: string
    /** For each order. Null without orders */
    averageRevenue: string | null
  }
  collected: { serviceCharge: string; vat: string; cash: string; card: string; total: string }
  /** By hour for a day, otherwise by day */
  breakdown: Slice[]
  items: ItemSales[]
  losses: {
    voidedOrders: number
    voidedValue: string
    voidedFoodCost: string
    cancelledLines: number
    cancelledFoodCost: string
    totalFoodCost: string
  }
  vat: { collected: string; reclaimable: string; difference: string }
  /** Null when the business is not registered for SSCL */
  sscl: { turnover: string; liableShare: string; rate: string; estimate: string } | null
}

export type DayEnd = { report: RevenueReport; shifts: ShiftSummary[]; openShifts: number }
