import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteErrorBoundary } from './RouteErrorBoundary'

let shouldFail = true

function FlakyPage() {
  if (shouldFail) {
    throw new Error('Fallo de render')
  }

  return <h1>Página recuperada</h1>
}

let root: Root | null = null
let container: HTMLDivElement | null = null

function renderFlakyRoute() {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <Outlet />,
        errorElement: <RouteErrorBoundary />,
        children: [{ path: 'rota', element: <FlakyPage /> }],
      },
    ],
    { initialEntries: ['/rota'] },
  )

  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container, { onRecoverableError: () => {} })

  act(() => {
    root?.render(<RouterProvider router={router} />)
  })
}

beforeEach(() => {
  shouldFail = true
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  if (root) {
    act(() => root?.unmount())
    root = null
  }
  container?.remove()
  container = null
  shouldFail = true
  vi.restoreAllMocks()
})

describe('RouteErrorBoundary', () => {
  it('FR-SHELL-05: un error de render muestra el error boundary con reintento', async () => {
    renderFlakyRoute()

    expect(await screen.findByRole('heading', { name: 'Algo salió mal' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('FR-SHELL-05: reintentar vuelve a renderizar la ruta', async () => {
    renderFlakyRoute()

    const retry = await screen.findByRole('button', { name: 'Reintentar' })

    shouldFail = false
    await userEvent.setup().click(retry)

    expect(await screen.findByRole('heading', { name: 'Página recuperada' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Algo salió mal' })).not.toBeInTheDocument()
  })
})
