import type { UserRole } from '../../shared/auth/types'
import { ROLE_LABELS } from '../../shared/constants/enums'
import { formatDateTime } from '../../shared/lib/dates'
import type { ProfileDto, ProfileModel } from './types'

export function roleLabel(role: string): string {
  return Object.hasOwn(ROLE_LABELS, role)
    ? ROLE_LABELS[role as UserRole]
    : '—'
}

/**
 * `FR-PROF-01`: exactly the four fields the endpoint returns; nothing else is
 * added to the card.
 */
export function mapProfile(profile: ProfileDto): ProfileModel {
  return {
    id: profile.id,
    username: profile.username,
    role: roleLabel(profile.role),
    createdAt: formatDateTime(profile.created_at),
  }
}
