import * as yup from 'yup'
import { aboveZero, money } from './decimal'

const reason = yup.string().trim().required('Enter the reason.').max(255, 'Use at most 255 characters.')

export const openShiftSchema = yup.object({
  openingFloat: money().required('Enter the cash in the drawer. Use 0 if it is empty.'),
})

export const cashMovementSchema = yup.object({
  amount: money().required('Enter the amount.').test('above-zero', 'The amount must be more than zero.', aboveZero),
  reason,
})

export const countSchema = yup.object({
  countedCash: money().required('Count the drawer and enter the total. Use 0 if it is empty.'),
})

export const differenceSchema = yup.object({ reason })
