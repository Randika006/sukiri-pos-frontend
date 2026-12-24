import { toApiError } from '@/api/errors'

/** Names the items that a missing ingredient is for, so the cashier knows what to take off. */
export function describeSendFailure(error: unknown): string {
  const { code, message, problem } = toApiError(error)
  if (code !== 'INSUFFICIENT_STOCK') {
    return message
  }
  const items = new Set(((problem?.shortages ?? []) as { items: string[] }[]).flatMap((shortage) => shortage.items))
  return `${message} Needed for: ${[...items].join(', ')}.`
}
