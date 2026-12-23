export type Customer = {
  id: number
  name: string
  /** In one form, such as "+94771234567" */
  phone: string
  email: string | null
  address: string | null
  /** Taxpayer Identification Number, 9 digits. Used on tax invoices. */
  tin: string | null
  notes: string | null
  /** False once the customer is removed */
  active: boolean
  version: number
}
