export type Role = 'ADMIN' | 'CASHIER'

export type User = {
  id: number
  username: string
  fullName: string
  role: Role
  active: boolean
  mustChangePassword: boolean
  version: number
}

export type Session = {
  accessToken: string
  user: User
}
