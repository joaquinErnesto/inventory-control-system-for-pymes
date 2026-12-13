import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { useEndSession } from '../features/auth/hooks/useEndSession'
import { AUTH_EXPIRED_EVENT } from '../shared/constants/events'

export function RootRoute() {
  const endSession = useEndSession()

  useEffect(() => {
    function handleSessionExpired() {
      endSession('expired')
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleSessionExpired)

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleSessionExpired)
    }
  }, [endSession])

  return <Outlet />
}
