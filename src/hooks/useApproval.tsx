import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, isAnswerLost, toApiError } from '@/api/errors'
import { ApprovalDialog } from '@/components/common/ApprovalDialog'
import type { Approval } from '@/types/order'

type Waiting = { message: string; approve: (approval: Approval) => Promise<void>; refuse: () => void }

/**
 * Asks for an admin only when the server says one is needed, then repeats the same action with their details.
 * Render `approvalDialog` on the page.
 */
export function useApproval(): {
  withApproval: <Result>(action: (approval?: Approval) => Promise<Result>) => Promise<Result>
  approvalDialog: ReactNode
} {
  const [waiting, setWaiting] = useState<Waiting>()
  const refuse = useRef<() => void>(undefined)

  // Leaving the page counts as no. Otherwise the action, and every change queued behind it, would wait for ever.
  useEffect(() => () => refuse.current?.(), [])

  async function withApproval<Result>(action: (approval?: Approval) => Promise<Result>): Promise<Result> {
    try {
      return await action()
    } catch (error) {
      const failure = toApiError(error)
      if (failure.code !== 'APPROVAL_REQUIRED') {
        throw failure
      }
      return new Promise<Result>((resolve, reject) => {
        /** An approved try got no answer, so the change may have been saved */
        let unsure = false
        refuse.current = () => {
          refuse.current = undefined
          setWaiting(undefined)
          reject(
            unsure
              ? new ApiError(
                  'NETWORK_ERROR',
                  'The connection was lost, so this may or may not have been saved. Check the order before you try again.',
                )
              : new ApiError('NOT_APPROVED', 'Nothing was changed, because no admin approved it.'),
          )
        }
        setWaiting({
          message: failure.message,
          // A wrong password is shown in the dialog, which stays open for another try.
          approve: async (approval) => {
            const before = unsure
            unsure = true
            try {
              const result = await action(approval)
              refuse.current = undefined
              setWaiting(undefined)
              resolve(result)
            } catch (error) {
              // A refusal is about this try only. An earlier one may still have been saved.
              unsure = before || isAnswerLost(error)
              throw error
            }
          },
          refuse: refuse.current,
        })
      })
    }
  }

  return {
    withApproval,
    approvalDialog: waiting && (
      <ApprovalDialog message={waiting.message} onApprove={waiting.approve} onClose={waiting.refuse} />
    ),
  }
}
