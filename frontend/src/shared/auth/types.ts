export type UserRole = 'admin' | 'employee'

export type AuthUser = {
  id: number
  username: string
  role: UserRole
}
