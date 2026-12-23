import * as yup from 'yup'
import { tin } from './customer'
import { printable } from './text'

export const buyerSchema = yup.object({
  buyerTin: tin().when('governmentBody', {
    is: false,
    then: (schema) => schema.required('Enter the buyer’s TIN.'),
  }),
  buyerName: printable(100).required('Enter the buyer’s name.'),
  buyerAddress: printable(255).required('Enter the buyer’s address.'),
})
