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
  purpose: string
  icon: LucideIcon
}

/** Screens in the main navigation, in the order of spec section 13 */
export const screens: Screen[] = [
  {
    path: '/new-order',
    roles: ['ADMIN', 'CASHIER'],
    label: 'New order',
    purpose: 'Choose items, send them to the kitchen, print the bill and take payment.',
    icon: ShoppingCart,
  },
  {
    path: '/shift',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Shift',
    purpose: 'Open and close your shift, and record cash in and out.',
    icon: Banknote,
  },
  {
    path: '/orders',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Orders',
    purpose: 'Find an order, then reprint, cancel or void it.',
    icon: ClipboardList,
  },
  {
    path: '/customers',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Customers',
    purpose: 'Search and edit customers, and see their past orders.',
    icon: Contact,
  },
  {
    path: '/items',
    roles: ['ADMIN'],
    label: 'Items',
    purpose: 'Manage the menu, prices, categories and recipes.',
    icon: Utensils,
  },
  {
    path: '/stock',
    roles: ['ADMIN'],
    label: 'Stock',
    purpose: 'Manage ingredients, deliveries, wastage and adjustments.',
    icon: Package,
  },
  {
    path: '/reports',
    roles: ['ADMIN', 'CASHIER'],
    label: 'Reports',
    purpose: 'See low stock, revenue and profit.',
    icon: ChartColumn,
  },
  {
    path: '/users',
    roles: ['ADMIN'],
    label: 'Users',
    purpose: 'Add, edit and deactivate the people who can log in.',
    icon: UserCog,
  },
  {
    path: '/settings',
    roles: ['ADMIN'],
    label: 'Settings',
    purpose: 'Change business details, service charge, VAT and the discount limit.',
    icon: Settings,
  },
]

export function screensFor(role: Role): Screen[] {
  return screens.filter((screen) => screen.roles.includes(role))
}
