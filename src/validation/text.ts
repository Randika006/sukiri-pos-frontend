import * as yup from 'yup'

/** Tickets and bills are printed in English, so only characters that every receipt printer has are allowed. */
export const printable = (max: number) =>
  yup
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .matches(/^[\x20-\x7E\n]*$/, 'Use English letters, numbers and common symbols only.')
