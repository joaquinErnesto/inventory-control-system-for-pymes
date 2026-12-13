import type { AuthUser } from '../../shared/auth/types'
import type { CurrentUserResponse } from './types'

export function mapCurrentUser(dto: CurrentUserResponse): AuthUser {
  return {
    id: dto.id,
    username: dto.username,
    role: dto.role,
  }
}
