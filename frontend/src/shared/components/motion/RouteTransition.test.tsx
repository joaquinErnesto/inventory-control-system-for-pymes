import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RouteTransition } from './RouteTransition'

function LocationProbe() {
  const { pathname, search } = useLocation()

  return <output data-testid="location">{`${pathname}${search}`}</output>
}

function renderTransition() {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <RouteTransition>
            <LocationProbe />
          </RouteTransition>
        ),
      },
    ],
    { initialEntries: ['/panel'] },
  )

  const result = render(<RouterProvider router={router} />)

  return { router, ...result }
}

describe('RouteTransition', () => {
  it('FR-UI-09: aplica motion-route y remonta al cambiar de pathname, no al cambiar la query', async () => {
    const { router, container } = renderTransition()

    const first = container.querySelector('.motion-route')

    expect(first).not.toBeNull()
    expect(first).toHaveClass('motion-route')
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/panel$/)

    await act(async () => {
      await router.navigate('/panel?page=2')
    })

    expect(screen.getByTestId('location')).toHaveTextContent(
      '/panel?page=2',
    )
    expect(container.querySelector('.motion-route')).toBe(first)

    await act(async () => {
      await router.navigate('/sales')
    })

    expect(container.querySelector('.motion-route')).not.toBe(first)
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/sales$/)
  })
})
