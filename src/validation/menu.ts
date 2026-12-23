import * as yup from 'yup'
import { aboveZero, money, quantity } from './decimal'
import { printable } from './text'

export const categorySchema = yup.object({
  name: yup.string().trim().required('Enter a name.').max(100, 'Use at most 100 characters.'),
})

export const itemSchema = yup.object({
  // Printed on kitchen tickets and bills
  name: printable(100).required('Enter a name.'),
  categoryId: yup.string().required('Choose a category.'),
  price: money().required('Enter the price.').test('above-zero', 'The price must be more than zero.', aboveZero),
  description: yup.string().trim().max(500, 'Use at most 500 characters.'),
})

export const recipeSchema = yup.object({
  lines: yup
    .array()
    .of(
      yup.object({
        ingredientId: yup.string().required('Choose an ingredient.'),
        quantity: quantity()
          .required('Enter a quantity.')
          .test('above-zero', 'Must be more than zero.', aboveZero),
      }),
    )
    .min(1, 'Add at least one ingredient.'),
})
