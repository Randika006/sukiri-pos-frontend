import { isAxiosError } from 'axios'
import type { ProblemResponse } from '@/types/api'

/** A failed request. Decide what to do from `code`, never from the message. */
export class ApiError extends Error {
  readonly code: string
  readonly status?: number
  readonly problem?: ProblemResponse

  constructor(code: string, message: string, status?: number, problem?: ProblemResponse) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.problem = problem
  }
}

function isProblem(data: unknown): data is ProblemResponse {
  return typeof data === 'object' && data !== null && 'code' in data && typeof data.code === 'string'
}

const NO_ANSWER = 'Cannot reach the server. Check the network connection, then try again.'

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }
  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError('NETWORK_ERROR', NO_ANSWER)
    }
    const { data, status } = error.response
    if (isProblem(data)) {
      return new ApiError(data.code, data.detail ?? 'The request failed.', status, data)
    }
    return new ApiError('UNKNOWN_ERROR', 'The server gave an unexpected answer. Please try again.', status)
  }
  return new ApiError('UNKNOWN_ERROR', 'Something went wrong. Please try again.')
}

/** True when it is not known whether the server did what was asked */
export function isAnswerLost(error: unknown): boolean {
  const { code } = toApiError(error)
  return code === 'NETWORK_ERROR' || code === 'UNKNOWN_ERROR'
}

/** For something that was sent to be saved. A lost answer does not mean that it was not saved. */
export function toSaveError(error: unknown): ApiError {
  const failure = toApiError(error)
  return failure.message === NO_ANSWER
    ? new ApiError(
        failure.code,
        'The connection was lost, so this may or may not have been saved. Check the latest details before you try again.',
      )
    : failure
}
