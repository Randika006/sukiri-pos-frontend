import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Only a lost connection is worth repeating. Other failures would give the same answer.
      retry: (failures, error) =>
        error instanceof ApiError && error.code === 'NETWORK_ERROR' && failures < 2,
    },
  },
})
