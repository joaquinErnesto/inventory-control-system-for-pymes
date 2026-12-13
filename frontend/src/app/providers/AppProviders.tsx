import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { loadSession } from '../../features/auth/session'
import { AuthProvider } from '../../shared/auth/AuthProvider'

const queryClient = new QueryClient()

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider loadSession={loadSession}>{children}</AuthProvider>
    </QueryClientProvider>
  )
}
