import * as yup from 'yup'
import { changeDue } from '@/lib/cash'
import type { DiscountType } from '@/types/order'
import { aboveZero, money, percent } from './decimal'
import { printable } from './text'

export const approvalSchema = yup.object({
  username: yup.string().trim().required('Enter the admin’s username.'),
  password: yup.string().required('Enter the admin’s password.'),
})

const discountValue = (type: DiscountType) =>
  (type === 'PERCENT' ? percent() : money())
    .required('Enter the discount.')
    .test('above-zero', 'The discount must be more than zero.', aboveZero)

export const discountSchema = yup.object({
  type: yup.string<DiscountType>().required(),
  value: yup.string().when('type', ([type]) => discountValue(type as DiscountType)),
  reason: yup.string().trim().max(255, 'Use at most 255 characters.'),
})

export const orderLineSchema = yup.object({
  quantity: yup
    .string()
    .trim()
    .required('Enter the quantity.')
    .matches(/^[1-9]\d{0,2}$/, { message: 'Enter a whole number from 1 to 999.', excludeEmptyString: true }),
  notes: printable(100),
})

/** 12 or more digits in a row, also with spaces or hyphens between them */
const CARD_NUMBER = /(\d[ -]?){12}/

export const paymentSchema = (total: string) =>
  yup.object({
    cashReceived: yup.string().when('method', {
      is: 'CASH',
      then: () =>
        money()
          .required('Enter the cash received.')
          .test(
            'enough',
            'This is less than the total.',
            (received) => !received || !money().isValidSync(received) || changeDue(total, received.trim()) !== undefined,
          ),
    }),
    cardReference: yup.string().when('method', {
      is: 'CARD',
      then: () =>
        printable(50).test(
          'no-card-number',
          'Enter the reference on the card slip, never the card number.',
          (reference) => !CARD_NUMBER.test(reference ?? ''),
        ),
    }),
  })

export const cancelSchema = yup.object({
  reason: yup.string().trim().required('Enter the reason.').max(255, 'Use at most 255 characters.'),
})

export const tableSchema = printable(20)
