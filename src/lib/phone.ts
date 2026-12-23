/** Shows a Sri Lankan number as people write it, "077 123 4567". Foreign numbers keep their country code. */
export function formatPhone(phone: string): string {
  const match = /^\+94(\d{2})(\d{3})(\d{4})$/.exec(phone)
  return match ? `0${match[1]} ${match[2]} ${match[3]}` : phone
}

/** Whether the text can only be a phone number, or the start of one */
export function looksLikePhone(text: string): boolean {
  return /^\+?[\d\s().-]*\d[\d\s().-]*$/.test(text.trim())
}
