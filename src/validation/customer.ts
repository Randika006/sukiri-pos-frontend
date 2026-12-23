import * as yup from 'yup'

/** Checked again by the server, which also stores every number in one form. */
const PHONE = /^(0[1-9]\d{8}|(\+|00)?94[1-9]\d{8}|(\+|00)(?!94)[1-9]\d{6,14})$/

const text = (max: number) => yup.string().trim().max(max, `Use at most ${max} characters.`)

export const tin = () =>
  yup.string().trim().matches(/^\d{9}$/, { message: 'A TIN has exactly 9 digits.', excludeEmptyString: true })

/** In any language, with at least one letter or digit. Sinhala and Tamil need the two joiners. */
function isVisible(name: string) {
  return (
    /[\p{L}\p{N}]/u.test(name) &&
    !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\u115F\u1160\u3164\uFFA0]/u.test(name.replace(/[\u200C\u200D]/g, ''))
  )
}

export const customerSchema = yup.object({
  name: text(100)
    .required('Enter a name.')
    .test('visible', 'Use letters, numbers and common symbols only.', (value) => !value || isVisible(value)),
  phone: yup
    .string()
    .required('Enter a phone number.')
    .test(
      'phone',
      'Enter a phone number such as 077 123 4567. Start a foreign number with + and its country code.',
      (value) => !value || PHONE.test(value.replace(/[\s().-]/g, '')),
    ),
  email: text(254).email('Enter an email address such as name@example.com.'),
  address: text(255),
  tin: tin(),
  notes: text(500),
})
