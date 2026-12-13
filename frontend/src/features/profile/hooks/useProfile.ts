import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { mapProfile } from '../mappers'
import { fetchProfile } from '../services/profileService'

/**
 * `FR-PROF-01`: the profile is server state, keyed under the users resource so
 * a user mutation refreshes it too.
 */
export function useProfile() {
  return useQuery({
    queryKey: queryKeys.users.me(),
    queryFn: fetchProfile,
    select: mapProfile,
  })
}
