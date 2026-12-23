import { useState } from 'react'
import { ApiError, isAnswerLost, toApiError } from '@/api/errors'

/**
 * For something that must happen only once, such as a payment. Use it in a dialog: one key lasts as long as the dialog is
 * open, so a repeat after a lost connection is counted once. While `unsure`, the details must stay the same.
 */
export function useSafeRepeat() {
  const [requestKey] = useState(() => crypto.randomUUID())
  const [unsure, setUnsure] = useState(false)

  async function once<Result>(send: (requestKey: string) => Promise<Result>): Promise<Result> {
    try {
      return await send(requestKey)
    } catch (error) {
      const answerLost = isAnswerLost(error)
      setUnsure(answerLost)
      throw answerLost
        ? new ApiError(
            toApiError(error).code,
            'The connection was lost, so this may or may not have been saved. Try again: it will be counted only once.',
          )
        : error
    }
  }

  return { once, unsure }
}
