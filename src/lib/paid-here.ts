/** Orders whose payment was taken in this tab. In memory only: after a reload, the change has been given. */
const orders = new Set<number>()

export function markPaidHere(orderId: number, paid: boolean) {
  if (paid) {
    orders.add(orderId)
  } else {
    orders.delete(orderId)
  }
}

export const wasPaidHere = (orderId: number) => orders.has(orderId)
