import * as yup from 'yup'
import { tin } from './customer'
import { percent } from './decimal'
import { printable } from './text'

const rate = () => percent().required('Enter a percentage. Use 0 for none.')

export const settingsSchema = yup.object({
  businessName: printable(100).required('Enter the business name.'),
  address: printable(255),
  phone: yup.string().trim().matches(/^(\+94|0)([ -]?\d){9}$/, {
    message: 'Enter a Sri Lankan number, such as 011 234 5678 or +94 77 123 4567.',
    excludeEmptyString: true,
  }),
  receiptFooter: printable(255),
  tin: tin(),
  serviceChargeRate: rate(),
  vatRate: rate(),
  cashierDiscountLimit: rate(),
  ssclRate: rate(),
  ssclLiableShare: rate(),
})
