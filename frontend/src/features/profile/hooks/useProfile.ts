import { useMutation, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/api/queryKeys'
import { mapProfile } from '../mappers'
import { changeOwnPassword, fetchProfile } from '../services/profileService'
import type { OwnPasswordPayload } from '../types'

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

/**
 * `FR-PROF-02` / B8: changing the password does not alter any visible field,
 * so the profile query is not invalidated.
 */
export function useChangeOwnPassword() {
  return useMutation({
    mutationFn: (payload: OwnPasswordPayload) => changeOwnPassword(payload),
  })
}
