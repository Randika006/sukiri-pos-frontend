import * as yup from 'yup'
import { aboveZero, money } from './decimal'
import { printable } from './text'

/** Printed on the shift report */
const reason = printable(255).required('Enter the reason.')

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
