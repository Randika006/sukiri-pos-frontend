import { keepPreviousData, useQuery, type QueryClient } from '@tanstack/react-query'
import * as api from '@/api/orders'
import type { Order } from '@/types/order'
import { kotsKey } from './useKots'
import { ingredientsKey } from './useStock'

const orderKey = (id: number | undefined) => ['order', id]
const ordersKey = ['orders']

export function useOrder(id: number | undefined) {
  return useQuery({ queryKey: orderKey(id), queryFn: () => api.getOrder(id!), enabled: id !== undefined })
}

export function useOrders(search: api.OrderSearch) {
  return useQuery({
    queryKey: [...ordersKey, 'search', search],
    queryFn: () => api.searchOrders(search),
    placeholderData: keepPreviousData,
  })
}

export function useCustomerOrders(customerId: number, page: number) {
  return useQuery({
    queryKey: [...ordersKey, 'customer', customerId, page],
    queryFn: () => api.listCustomerOrders(customerId, page),
    placeholderData: keepPreviousData,
  })
}

export function readOrder(queryClient: QueryClient, id: number): Order | undefined {
  return queryClient.getQueryData<Order>(orderKey(id))
}

/** Shows the order as the server just returned it, and reloads the lists it appears in. */
export function storeOrder(queryClient: QueryClient, order: Order) {
  queryClient.setQueryData(orderKey(order.id), order)
  reloadRelated(queryClient, order.id)
}

function reloadRelated(queryClient: QueryClient, id: number) {
  void queryClient.invalidateQueries({ queryKey: ordersKey })
  // Sending to the kitchen uses stock.
  void queryClient.invalidateQueries({ queryKey: ingredientsKey })
  void queryClient.invalidateQueries({ queryKey: [...kotsKey, id] })
  void queryClient.invalidateQueries({ queryKey: ['bills', id] })
  void queryClient.invalidateQueries({ queryKey: ['taxInvoices', id] })
}

/** After a failure, what is shown may be out of date. If the answer was lost, there may be a new ticket or bill too. */
export function reloadOrder(queryClient: QueryClient, id: number) {
  reloadRelated(queryClient, id)
  return queryClient.invalidateQueries({ queryKey: orderKey(id) })
}
