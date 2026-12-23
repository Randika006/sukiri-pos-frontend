import * as yup from 'yup'

const newPassword = yup
  .string()
  .required('Enter a password.')
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.')

const fullName = yup.string().trim().required('Enter the name.').max(100, 'Use at most 100 characters.')

export const loginSchema = yup.object({
  username: yup.string().trim().required('Enter your username.'),
  password: yup.string().required('Enter your password.'),
})

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required('Enter your current password.'),
  newPassword: newPassword.notOneOf(
    [yup.ref('currentPassword')],
    'Choose a password that is different from the current one.',
  ),
  confirmPassword: yup
    .string()
    .required('Type the new password again.')
    .oneOf([yup.ref('newPassword')], 'The two passwords are different.'),
})

export const newUserSchema = yup.object({
  fullName,
  username: yup
    .string()
    .trim()
    .required('Enter a username.')
    .min(3, 'Use at least 3 characters.')
    .max(50, 'Use at most 50 characters.')
    .matches(/^[A-Za-z0-9._-]*$/, 'Use only letters, numbers, dots, dashes and underscores.'),
  password: newPassword,
})

export const editUserSchema = yup.object({ fullName })

export const resetPasswordSchema = yup.object({ password: newPassword })
