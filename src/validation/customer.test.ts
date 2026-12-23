import { describe, expect, it } from 'vitest'
import { customerSchema } from './customer'

const isValid = (name: string) => customerSchema.isValidSync({ name, phone: '0771234567' })

describe('the name of a customer', () => {
  it.each(['ශ්\u200Dරී පෙරේරා', 'முருகன்', "D'Silva & Sons (Pvt) Ltd.", 'O’Brien-Perera'])('can be %s', (name) => {
    expect(isValid(name)).toBe(true)
  })

  it.each(['\u200B', '\u3164', '\u00AD\u200D', 'Nimal\u0007', 'Nimal\u202Elamin', '...'])(
    'can always be seen (%j is refused)',
    (name) => {
      expect(isValid(name)).toBe(false)
    },
  )
})
