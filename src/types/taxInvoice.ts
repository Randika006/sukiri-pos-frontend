import type { PrintJob } from './print'

export type TaxInvoice = {
  /** Such as "26DEC_SH01_1" */
  number: string
  invoiceDate: string
  supplyDate: string
  /** Null only for a government body that is not VAT-registered */
  buyerTin: string | null
  buyerName: string
  buyerAddress: string
  valueOfSupply: string
  vat: string
  total: string
  issuedBy: string
  /** Null unless the order was voided */
  cancelledAt: string | null
  lastPrint: PrintJob
}
