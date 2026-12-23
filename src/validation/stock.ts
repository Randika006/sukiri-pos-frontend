import * as yup from 'yup'
import { aboveZero, money, quantity } from './decimal'

const changedQuantity = quantity()
  .required('Enter the quantity.')
  .test('above-zero', 'The quantity must be more than zero.', aboveZero)

const reason = yup.string().trim().max(255, 'Use at most 255 characters.')

export const ingredientSchema = yup.object({
  name: yup.string().trim().required('Enter a name.').max(100, 'Use at most 100 characters.'),
  unit: yup.string().required('Choose a unit.'),
  lowStockLevel: quantity().required('Enter the low stock level. Use 0 to be warned only when it runs out.'),
})

export const deliverySchema = yup.object({
  quantity: changedQuantity,
  costBeforeVat: money().required('Enter the cost. Use 0 if it was free.'),
  vatPaid: money(),
})

export const wastageSchema = yup.object({ quantity: changedQuantity, reason })

export const adjustmentSchema = yup.object({
  quantity: changedQuantity,
  reason: reason.required('Enter the reason.'),
})
