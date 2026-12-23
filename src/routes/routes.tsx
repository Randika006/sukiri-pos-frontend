import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { CustomersPage } from '@/pages/customers/CustomersPage'
import { ItemsPage } from '@/pages/items/ItemsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { ShiftPage } from '@/pages/shift/ShiftPage'
import { StockPage } from '@/pages/stock/StockPage'
import { ChangePasswordPage } from '@/pages/change-password/ChangePasswordPage'
import { ErrorPage } from '@/pages/ErrorPage'
import { LogoutPage } from '@/pages/LogoutPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { NewOrderPage } from '@/pages/new-order/NewOrderPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OrdersPage } from '@/pages/orders/OrdersPage'
import { ReportsPage } from '@/pages/reports/ReportsPage'
import { UsersPage } from '@/pages/users/UsersPage'
import { screens } from './navigation'
import { RequireLogin } from './RequireLogin'
import { RequireRole } from './RequireRole'

const pages: Record<string, React.ReactNode> = {
  '/new-order': <NewOrderPage />,
  '/shift': <ShiftPage />,
  '/orders': <OrdersPage />,
  '/customers': <CustomersPage />,
  '/items': <ItemsPage />,
  '/stock': <StockPage />,
  '/reports': <ReportsPage />,
  '/users': <UsersPage />,
  '/settings': <SettingsPage />,
}

export const routes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireLogin allowTemporaryPassword />,
        children: [{ path: '/logout', element: <LogoutPage /> }],
      },
      {
        element: <RequireLogin />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <Navigate to={screens[0].path} replace /> },
              ...screens.map((screen) => ({
                path: screen.path,
                element: (
                  <RequireRole roles={screen.roles}>
                    {pages[screen.path]}
                  </RequireRole>
                ),
              })),
              { path: '/change-password', element: <ChangePasswordPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]
