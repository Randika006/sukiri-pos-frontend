import {
  Banknote,
  ChartColumn,
  ClipboardList,
  Contact,
  Package,
  Settings,
  ShoppingCart,
  UserCog,
  Utensils,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/types/auth'

export type Screen = {
  path: string
  /** Who can open it. Cashiers see only the low stock report under Reports. */
  roles: Role[]
  label: string
  icon: LucideIcon
}

/** Screens in the main navigation, in the order of spec section 13 */
export const screens: Screen[] = [
  {
    path: '/new-order',
    roles: ['ADMIN', 'CASHIER'],
    label: 'New order',
    icon: ShoppingCart,
  },
  {
    path: '/shift',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Shift',
    icon: Banknote,
  },
  {
    path: '/orders',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Orders',
    icon: ClipboardList,
  },
  {
    path: '/customers',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Customers',
    icon: Contact,
  },
  {
    path: '/items',
    roles: ['ADMIN'],
    label: 'Items',
    icon: Utensils,
  },
  {
    path: '/stock',
    roles: ['ADMIN'],
    label: 'Stock',
    icon: Package,
  },
  {
    path: '/reports',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Reports',
    icon: ChartColumn,
  },
  {
    path: '/users',
    roles: ['ADMIN'],
    label: 'Users',
    icon: UserCog,
  },
  {
    path: '/settings',
    roles: ['ADMIN'],
    label: 'Settings',
    icon: Settings,
  },
]

export function screensFor(role: Role): Screen[] {
  return screens.filter((screen) => screen.roles.includes(role))
}
