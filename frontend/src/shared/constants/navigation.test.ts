import { describe, expect, it } from 'vitest'
import { homePathByRole, navigationLocation, visibleNavigation } from './navigation'

function navigationLabels(role: 'admin' | 'employee'): string[] {
  return visibleNavigation(role).flatMap((section) => section.items.map((item) => item.label))
}

describe('homePathByRole', () => {
  it('FR-AUTH-01: envía al admin a /panel y al empleado a /operacion', () => {
    expect(homePathByRole('admin')).toBe('/panel')
    expect(homePathByRole('employee')).toBe('/operacion')
  })
})

describe('visibleNavigation', () => {
  it('FR-SHELL-02: el admin accede a Reportes, Usuarios y Recepción', () => {
    const labels = navigationLabels('admin')

    expect(labels).toEqual(expect.arrayContaining(['Reportes', 'Usuarios', 'Recepción']))
    expect(labels).toContain('Panel')
    expect(labels).not.toContain('Operación')
  })

  it('FR-SHELL-02: el empleado no ve Reportes, Usuarios ni Recepción', () => {
    const labels = navigationLabels('employee')
    const sections = visibleNavigation('employee').map((section) => section.label)

    expect(labels).not.toContain('Reportes')
    expect(labels).not.toContain('Usuarios')
    expect(labels).not.toContain('Recepción')
    expect(sections).not.toContain('Análisis')
    expect(sections).not.toContain('Administración')
  })

  it('FR-SHELL-02: el empleado conserva la navegación de lectura permitida', () => {
    const labels = navigationLabels('employee')

    expect(labels).toEqual(
      expect.arrayContaining([
        'Operación',
        'Punto de venta',
        'Ventas',
        'Pérdidas',
        'Productos',
        'Lotes',
        'Movimientos',
        'Categorías',
        'Proveedores',
        'Clientes',
      ]),
    )
  })
})

describe('navigationLocation', () => {
  it('FR-SHELL-03: devuelve la sección y la etiqueta de la ruta activa', () => {
    expect(navigationLocation('/products')).toEqual({ section: 'Inventario', label: 'Productos' })
  })

  it('FR-SHELL-03: resuelve rutas anidadas por el prefijo más específico', () => {
    expect(navigationLocation('/inventory/batches/12')).toEqual({
      section: 'Inventario',
      label: 'Lotes',
    })
    expect(navigationLocation('/reports/low-stock')).toEqual({
      section: 'Análisis',
      label: 'Reportes',
    })
  })

  it('FR-SHELL-03: no inventa una ubicación para rutas desconocidas', () => {
    expect(navigationLocation('/ruta-inexistente')).toBeNull()
  })
})
