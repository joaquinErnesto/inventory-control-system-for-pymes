import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { mapUsers } from '../mappers'
import {
  changeUserPassword,
  createUser,
  fetchUser,
  fetchUsers,
  updateUser,
} from '../services/usersService'
import type { UserCreatePayload, UserUpdatePayload } from '../types'

/**
 * `FR-USR-01`: paginated list from `GET /users` (admin only).
 */
export function useUsers(params: SortedListParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => fetchUsers(params),
    select: mapUsers,
    placeholderData: keepPreviousData,
  })
}

export function useUser(id: number | null) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? 0),
    queryFn: () => fetchUser(id ?? 0),
    enabled: id !== null,
  })
}

function useInvalidateUsers() {
  const queryClient = useQueryClient()

  return function invalidateUsers() {
    void invalidateForMutation(queryClient, 'user')
  }
}

export function useCreateUser() {
  const invalidateUsers = useInvalidateUsers()

  return useMutation({
    mutationFn: (payload: UserCreatePayload) => createUser(payload),
    onSuccess: invalidateUsers,
  })
}

export function useUpdateUser() {
  const invalidateUsers = useInvalidateUsers()

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UserUpdatePayload }) =>
      updateUser(id, payload),
    onSuccess: invalidateUsers,
  })
}

/**
 * `FR-USR-03`: changing a password does not alter the list, so it only
 * invalidates the user resource.
 */
export function useChangeUserPassword() {
  const invalidateUsers = useInvalidateUsers()

  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      changeUserPassword(id, password),
    onSuccess: invalidateUsers,
  })
}
