import { describe, expect, it } from 'vitest'
import type { RouteObject } from 'react-router'
import { paths } from '../shared/constants/navigation'
import { appRouteChildren } from './AppRoutes'

/**
 * SPEC §6.16 — Routes and screens. Every documented route must exist as a
 * lazily loaded screen, and no undocumented screen route may be registered.
 */
const SCREEN_ROUTES = [
  { screen: 'Login', path: paths.login, spec: '/login' },
  { screen: 'Admin_Dashboard', path: paths.panel, spec: '/panel' },
  { screen: 'Operation_Dashboard', path: paths.operation, spec: '/operacion' },
  { screen: 'Products', path: paths.products, spec: '/products' },
  { screen: 'Product_Detail', path: paths.productDetail, spec: '/products/:id' },
  { screen: 'Product_Form', path: paths.productNew, spec: '/products/new' },
  {
    screen: 'Product_Form',
    path: paths.productEdit,
    spec: '/products/:id/edit',
  },
  { screen: 'Categories', path: paths.categories, spec: '/categories' },
  { screen: 'Providers', path: paths.suppliers, spec: '/suppliers' },
  { screen: 'Customers', path: paths.customers, spec: '/customers' },
  { screen: 'Batches', path: paths.batches, spec: '/inventory/batches' },
  {
    screen: 'Batch_Detail',
    path: paths.batchDetail,
    spec: '/inventory/batches/:id',
  },
  {
    screen: 'Batch_Audit',
    path: paths.batchAudit,
    spec: '/inventory/batches/:id/audit',
  },
  {
    screen: 'Recieve_Inventory',
    path: paths.receive,
    spec: '/inventory/receive',
  },
  {
    screen: 'Movements',
    path: paths.movements,
    spec: '/inventory/movements',
  },
  { screen: 'Point_Of_Sale', path: paths.pos, spec: '/pos' },
  {
    screen: 'Sales_Receipt',
    path: paths.receipt,
    spec: '/sales/:id/receipt',
  },
  { screen: 'Sales_History', path: paths.sales, spec: '/sales' },
  { screen: 'Losses', path: paths.losses, spec: '/losses' },
  { screen: 'Record_Loss', path: paths.lossNew, spec: '/losses/new' },
  { screen: 'Report_Hub', path: paths.reports, spec: '/reports' },
  {
    screen: 'Low_Stock_Report',
    path: paths.reportsLowStock,
    spec: '/reports/low-stock',
  },
  {
    screen: 'Next_To_Sell_Report',
    path: paths.reportsExpiring,
    spec: '/reports/expiring',
  },
  {
    screen: 'Sales_Performance',
    path: paths.reportsPerformance,
    spec: '/reports/sales-performance',
  },
  {
    screen: 'Batch_Audit',
    path: paths.reportsBatchAudit,
    spec: '/reports/batch-audit',
  },
  {
    screen: 'Batch_Audit',
    path: paths.reportsBatchAuditDetail,
    spec: '/reports/batch-audit/:id',
  },
  { screen: 'Users', path: paths.users, spec: '/users' },
  { screen: 'User_Form', path: paths.usersNew, spec: '/users/new' },
  { screen: 'User_Form', path: paths.userEdit, spec: '/users/:id/edit' },
  { screen: 'My_Profile', path: paths.profile, spec: '/profile' },
] as const

type RegisteredRoute = {
  path: string
  route: RouteObject
}

function flatten(routes: readonly RouteObject[]): RegisteredRoute[] {
  return routes.flatMap((route) => [
    ...(route.path === undefined ? [] : [{ path: route.path, route }]),
    ...(route.children ? flatten(route.children) : []),
  ])
}

const registered = flatten(appRouteChildren)

function findRoute(path: string): RouteObject | undefined {
  return registered.find((entry) => entry.path === path)?.route
}

async function componentOf(path: string) {
  const route = findRoute(path)

  if (!route?.lazy) {
    throw new Error(`La ruta ${path} no está registrada como diferida.`)
  }

  // `RouteObject['lazy']` accepts both a function and an object of per-property
  // loaders. Every screen in `AppRoutes` uses the function form (asserted
  // above), so narrow it before calling.
  if (typeof route.lazy !== 'function') {
    throw new Error(`La ruta ${path} no declara una función de carga diferida.`)
  }

  const loaded = await route.lazy()

  return loaded.Component
}

describe('route contract (SPEC §6.16)', () => {
  it('las constantes de ruta coinciden con la tabla del SPEC', () => {
    for (const entry of SCREEN_ROUTES) {
      expect(entry.path, entry.screen).toBe(entry.spec)
    }
  })

  it('cada pantalla documentada está registrada exactamente una vez', () => {
    for (const entry of SCREEN_ROUTES) {
      const matches = registered.filter((item) => item.path === entry.path)

      expect(matches, `${entry.screen} (${entry.path})`).toHaveLength(1)
    }
  })

  it('cada pantalla se carga de forma diferida', () => {
    for (const entry of SCREEN_ROUTES) {
      const route = findRoute(entry.path)

      expect(route, entry.path).toBeDefined()
      expect(route?.lazy, entry.path).toBeTypeOf('function')
      expect(route?.element, entry.path).toBeUndefined()
    }
  })

  it('cada pantalla resuelve un componente real', async () => {
    for (const entry of SCREEN_ROUTES) {
      await expect(componentOf(entry.path), entry.screen).resolves.toBeTypeOf(
        'function',
      )
    }
  })

  it('no hay rutas de pantalla fuera de la tabla del SPEC', () => {
    const documented = new Set<string>(SCREEN_ROUTES.map((entry) => entry.path))
    const undocumented = registered
      .map((entry) => entry.path)
      .filter((path) => path !== '/' && path !== '*' && !documented.has(path))

    expect(undocumented).toEqual([])
  })

  it('Batch_Audit abre la misma pantalla que el detalle del lote', async () => {
    const detail = await componentOf(paths.batchDetail)
    const audit = await componentOf(paths.batchAudit)

    expect(audit).toBe(detail)
  })
})
