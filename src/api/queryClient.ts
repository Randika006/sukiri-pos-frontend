import { QueryClient, type DefaultOptions } from '@tanstack/react-query'
import { ApiError } from './errors'

/**
 * Without `always`, a request made while the till is offline would wait without a message and then run by itself when the
 * network returns. A payment or a kitchen ticket must never happen late.
 */
export const defaultOptions = {
  mutations: { networkMode: 'always' },
  queries: {
    networkMode: 'always',
    refetchOnReconnect: true,
    // Only a lost connection is worth repeating. Other failures would give the same answer.
    retry: (failures, error) =>
        error instanceof ApiError && error.code === 'NETWORK_ERROR' && failures < 2,
  },
} satisfies DefaultOptions

export const queryClient = new QueryClient({ defaultOptions })
