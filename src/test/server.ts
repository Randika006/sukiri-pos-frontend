import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { apiClient } from '@/api/client'
import { authClient } from '@/api/session'
import type { PageOf } from '@/types/api'
import type { User } from '@/types/auth'
import type { Item } from '@/types/menu'
import type { Order } from '@/types/order'
import type { Settings } from '@/types/settings'
import type { Ingredient } from '@/types/stock'

export type FakeRequest = { body: unknown; params: Record<string, unknown>; token?: string }
type Reply = { status: number; data?: unknown }
type Handler = (request: FakeRequest) => Reply | Promise<Reply>

/** Answers API requests in tests. Keys look like "GET /users". */
export function fakeServer(handlers: Record<string, Handler>) {
  const calls: string[] = []
  const adapter = async (config: InternalAxiosRequestConfig) => {
    const key = `${config.method?.toUpperCase()} ${config.url}`
    calls.push(key)
    const handler = handlers[key]
    if (!handler) {
      throw new Error(`No fake answer for ${key}`)
    }
    const { status, data } = await handler({
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      params: config.params ?? {},
      token: config.headers.get('Authorization')?.toString().replace('Bearer ', ''),
    })
    const response = { status, data, config, headers: {}, statusText: '' } as AxiosResponse
    if (status >= 400) {
      throw new AxiosError('failed', undefined, config, null, response)
    }
    return response
  }
  apiClient.defaults.adapter = adapter
  authClient.defaults.adapter = adapter
  return { calls, handlers }
}

export function problem(status: number, code: string, detail: string, extra: object = {}): Reply {
  return { status, data: { status, code, detail, ...extra } }
}

export const notLoggedIn = problem(401, 'NOT_AUTHENTICATED', 'Log in to continue.')

export function testUser(changes: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'admin',
    fullName: 'Kamala Admin',
    role: 'ADMIN',
    active: true,
    mustChangePassword: false,
    version: 0,
    ...changes,
  }
}

export function session(user: User, accessToken = 'token-1'): Reply {
  return { status: 200, data: { accessToken, user } }
}

export function pageOf<T>(content: T[]): PageOf<T> {
  return { content, page: 0, size: 20, totalElements: content.length, totalPages: 1 }
}

export function testIngredient(changes: Partial<Ingredient> = {}): Ingredient {
  return {
    id: 1,
    name: 'Chicken',
    unit: 'GRAM',
    quantity: '1500.000',
    lowStockLevel: '500.000',
    low: false,
    averageUnitCost: '0.320000',
    active: true,
    version: 0,
    ...changes,
  }
}

export function testSettings(changes: Partial<Settings> = {}): Settings {
  return {
    businessName: 'Sukiri Hotel',
    address: null,
    phone: null,
    receiptFooter: 'Thank you! Come again.',
    tin: null,
    serviceChargeRate: '10.00',
    serviceChargeOnDineIn: true,
    serviceChargeOnTakeaway: false,
    vatRegistered: true,
    vatRate: '18.00',
    pricesIncludeServiceCharge: false,
    pricesIncludeVat: false,
    cashierDiscountLimit: '10.00',
    ssclRegistered: false,
    ssclRate: '2.50',
    ssclLiableShare: '100.00',
    version: 3,
    ...changes,
  }
}

export function testItem(changes: Partial<Item> = {}): Item {
  return {
    id: 1,
    name: 'Chicken Kottu',
    categoryId: 1,
    categoryName: 'Kottu',
    price: '1200.00',
    description: null,
    available: true,
    active: true,
    hasRecipe: true,
    inStock: true,
    imageId: null,
    version: 0,
    ...changes,
  }
}

export function testOrder(changes: Partial<Order> = {}): Order {
  return {
    id: 123,
    orderType: 'DINE_IN',
    tableRef: null,
    customer: null,
    status: 'DRAFT',
    lines: [testLine()],
    discount: null,
    grossSubtotal: '1200.00',
    lineDiscountTotal: '0.00',
    orderDiscountAmount: '0.00',
    netSubtotal: '1200.00',
    serviceChargeRate: '10.00',
    serviceCharge: '120.00',
    vatRate: '18.00',
    vat: '237.60',
    total: '1557.60',
    pricesIncludeServiceCharge: false,
    pricesIncludeVat: false,
    cancelReason: null,
    createdBy: 'Nimal',
    createdAt: '2026-12-23T14:12:00Z',
    ...changes,
  }
}

export function testLine(changes: Partial<Order['lines'][number]> = {}): Order['lines'][number] {
  return {
    id: 1,
    itemId: 1,
    itemName: 'Chicken Kottu',
    unitPrice: '1200.00',
    quantity: 1,
    notes: null,
    status: 'PENDING',
    discount: null,
    lineTotal: '1200.00',
    ...changes,
  }
}
