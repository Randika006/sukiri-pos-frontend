/** Rates are percentages as text, such as "18.00". */
export type Settings = {
  businessName: string
  address: string | null
  phone: string | null
  receiptFooter: string | null
  /** Taxpayer Identification Number, 9 digits */
  tin: string | null
  serviceChargeRate: string
  serviceChargeOnDineIn: boolean
  serviceChargeOnTakeaway: boolean
  vatRegistered: boolean
  vatRate: string
  pricesIncludeServiceCharge: boolean
  pricesIncludeVat: boolean
  /** The largest total discount a cashier can give without approval */
  cashierDiscountLimit: string
  ssclRegistered: boolean
  ssclRate: string
  /** The part of turnover that SSCL is charged on */
  ssclLiableShare: string
  version: number
}
