import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { ErrorPage } from '@/pages/ErrorPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { screens } from './navigation'

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Navigate to={screens[0].path} replace /> },
      // Each feature replaces its placeholder with the real page.
      ...screens.map((screen) => ({
        path: screen.path,
        element: <ComingSoonPage screen={screen} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
