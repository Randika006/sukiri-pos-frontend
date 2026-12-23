import {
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

export type Screen = {
  path: string
  label: string
  purpose: string
  icon: LucideIcon
}

/** Screens in the main navigation, in the order of spec section 13 */
export const screens: Screen[] = [
  {
    path: '/new-order',
    label: 'New order',
    purpose: 'Choose items, send them to the kitchen, print the bill and take payment.',
    icon: ShoppingCart,
  },
  {
    path: '/orders',
    label: 'Orders',
    purpose: 'Find an order, then reprint, cancel or void it.',
    icon: ClipboardList,
  },
  {
    path: '/customers',
    label: 'Customers',
    purpose: 'Search and edit customers, and see their past orders.',
    icon: Contact,
  },
  {
    path: '/items',
    label: 'Items',
    purpose: 'Manage the menu, prices, categories and recipes.',
    icon: Utensils,
  },
  {
    path: '/stock',
    label: 'Stock',
    purpose: 'Manage ingredients, deliveries, wastage and adjustments.',
    icon: Package,
  },
  {
    path: '/reports',
    label: 'Reports',
    purpose: 'See low stock, revenue and profit.',
    icon: ChartColumn,
  },
  {
    path: '/users',
    label: 'Users',
    purpose: 'Add, edit and deactivate the people who can log in.',
    icon: UserCog,
  },
  {
    path: '/settings',
    label: 'Settings',
    purpose: 'Change business details, service charge, VAT and the discount limit.',
    icon: Settings,
  },
]
