import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { defaultOptions } from '@/api/queryClient'
import { AuthProvider } from '@/context/AuthProvider'
import { routes } from '@/routes/routes'

export function openApp(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { ...defaultOptions, queries: { ...defaultOptions.queries, retry: false } } })}>
      <AuthProvider>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}
