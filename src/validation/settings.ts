import * as yup from 'yup'
import { percent } from './decimal'

/** Bills are printed in English, so only characters that every receipt printer has are allowed. */
const printable = (max: number) =>
  yup
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .matches(/^[\x20-\x7E\n]*$/, 'Use English letters, numbers and common symbols only.')

const rate = () => percent().required('Enter a percentage. Use 0 for none.')

export const settingsSchema = yup.object({
  businessName: printable(100).required('Enter the business name.'),
  address: printable(255),
  phone: yup.string().trim().matches(/^(\+94|0)([ -]?\d){9}$/, {
    message: 'Enter a Sri Lankan number, such as 011 234 5678 or +94 77 123 4567.',
    excludeEmptyString: true,
  }),
  receiptFooter: printable(255),
  tin: yup.string().trim().matches(/^\d{9}$/, { message: 'A TIN has exactly 9 digits.', excludeEmptyString: true }),
  serviceChargeRate: rate(),
  vatRate: rate(),
  cashierDiscountLimit: rate(),
  ssclRate: rate(),
  ssclLiableShare: rate(),
})
