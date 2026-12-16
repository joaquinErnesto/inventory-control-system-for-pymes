import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { invalidateForMutation } from '../../../shared/api/invalidation'
import {
  queryKeys,
  type SearchParams,
  type SortedListParams,
} from '../../../shared/api/queryKeys'
import { mapUsers } from '../mappers'
import {
  changeUserPassword,
  createUser,
  fetchUser,
  fetchUsers,
  searchUsers,
  updateUser,
} from '../services/usersService'
import type { UserCreatePayload, UserUpdatePayload } from '../types'

export type UserListSource =
  | { mode: 'list'; params: SortedListParams }
  | { mode: 'search'; params: SearchParams }

function requestUsers(source: UserListSource) {
  return source.mode === 'search'
    ? searchUsers(source.params)
    : fetchUsers(source.params)
}

/**
 * `FR-USR-01` / `FR-USR-04`: admin-only list from `GET /users` or username
 * search from `GET /users/search/`, both paginated.
 */
export function useUsers(source: UserListSource) {
  const queryKey =
    source.mode === 'search'
      ? queryKeys.users.search(source.params)
      : queryKeys.users.list(source.params)

  return useQuery({
    queryKey,
    queryFn: () => requestUsers(source),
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
