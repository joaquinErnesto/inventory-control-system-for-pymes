import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { loadSession } from '../../features/auth/session'
import { AuthProvider } from '../../shared/auth/AuthProvider'
import { shouldRetryQuery } from './queryRetry'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: shouldRetryQuery },
  },
})

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider loadSession={loadSession}>{children}</AuthProvider>
    </QueryClientProvider>
  )
}
