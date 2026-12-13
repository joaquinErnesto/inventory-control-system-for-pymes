import { isRouteErrorResponse, useLocation, useNavigate, useRouteError } from 'react-router'
import { Button } from '../shared/components/ui/Button'
import { Icon } from '../shared/components/ui/Icon'

export function RouteErrorBoundary() {
  const error = useRouteError()
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()

  const detail = isRouteErrorResponse(error)
    ? `La solicitud falló con el estado ${error.status}.`
    : 'Ocurrió un error inesperado al mostrar esta pantalla.'

  const retry = () => navigate(`${pathname}${search}${hash}`, { replace: true })

  return (
    <div role="alert" className="flex min-h-dvh items-center justify-center bg-paper p-6">
      <div className="w-full max-w-xl rounded-lg border border-line bg-surface p-8">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-danger">Error</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink">Algo salió mal</h1>
        <p className="mt-2 text-sm text-muted">{detail}</p>
        <Button className="mt-6" onClick={retry}>
          <Icon name="refresh" className="text-base" />
          <span>Reintentar</span>
        </Button>
      </div>
    </div>
  )
}
