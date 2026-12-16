import { can, type Permission } from '../auth/permissions'
import type { UserRole } from '../auth/types'

export const paths = {
  login: '/login',
  panel: '/panel',
  operation: '/operacion',
  products: '/products',
  productDetail: '/products/:id',
  productNew: '/products/new',
  productEdit: '/products/:id/edit',
  categories: '/categories',
  suppliers: '/suppliers',
  customers: '/customers',
  batches: '/inventory/batches',
  batchDetail: '/inventory/batches/:id',
  batchAudit: '/inventory/batches/:id/audit',
  receive: '/inventory/receive',
  movements: '/inventory/movements',
  pos: '/pos',
  sales: '/sales',
  receipt: '/sales/:id/receipt',
  losses: '/losses',
  lossNew: '/losses/new',
  users: '/users',
  usersNew: '/users/new',
  userEdit: '/users/:id/edit',
  profile: '/profile',
  reports: '/reports',
  reportsLowStock: '/reports/low-stock',
  reportsExpiring: '/reports/expiring',
  reportsPerformance: '/reports/sales-performance',
  reportsBatchAudit: '/reports/batch-audit',
  reportsBatchAuditDetail: '/reports/batch-audit/:id',
} as const

export type NavigationItem = {
  label: string
  to: string
  icon: string
  permission?: Permission
}

export type NavigationSection = {
  label: string
  items: readonly NavigationItem[]
}

export const navigationSections: readonly NavigationSection[] = [
  {
    label: 'Operación',
    items: [
      { label: 'Panel', to: paths.panel, icon: 'grid_view', permission: 'dashboard:admin' },
      {
        label: 'Operación',
        to: paths.operation,
        icon: 'point_of_sale',
        permission: 'dashboard:employee',
      },
      { label: 'Punto de venta', to: paths.pos, icon: 'shopping_cart_checkout' },
      { label: 'Ventas', to: paths.sales, icon: 'receipt_long' },
      { label: 'Pérdidas', to: paths.losses, icon: 'remove_shopping_cart' },
    ],
  },
  {
    label: 'Inventario',
    items: [
      { label: 'Productos', to: paths.products, icon: 'package_2' },
      { label: 'Lotes', to: paths.batches, icon: 'layers' },
      {
        label: 'Recepción',
        to: paths.receive,
        icon: 'move_to_inbox',
        permission: 'inventory:receive',
      },
      { label: 'Movimientos', to: paths.movements, icon: 'swap_horiz' },
    ],
  },
  {
    label: 'Directorio',
    items: [
      { label: 'Categorías', to: paths.categories, icon: 'category' },
      { label: 'Proveedores', to: paths.suppliers, icon: 'local_shipping' },
      { label: 'Clientes', to: paths.customers, icon: 'groups' },
    ],
  },
  {
    label: 'Análisis',
    items: [
      { label: 'Reportes', to: paths.reports, icon: 'monitoring', permission: 'reports:read' },
    ],
  },
  {
    label: 'Administración',
    items: [
      {
        label: 'Usuarios',
        to: paths.users,
        icon: 'manage_accounts',
        permission: 'users:read',
      },
    ],
  },
]

export function visibleNavigation(role: UserRole): NavigationSection[] {
  return navigationSections.flatMap((section) => {
    const items = section.items.filter((item) => !item.permission || can(role, item.permission))

    return items.length > 0 ? [{ label: section.label, items }] : []
  })
}

export type NavigationLocation = {
  section: string
  label: string
}

export function navigationLocation(pathname: string): NavigationLocation | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  const candidates = navigationSections.flatMap((section) =>
    section.items.map((item) => ({
      section: section.label,
      label: item.label,
      path: item.to,
    })),
  )

  const match = candidates
    .filter(
      (candidate) =>
        normalized === candidate.path || normalized.startsWith(`${candidate.path}/`),
    )
    .sort((left, right) => right.path.length - left.path.length)[0]

  return match ? { section: match.section, label: match.label } : null
}

export function loginPath(reason?: 'expired'): string {
  return reason === 'expired' ? `${paths.login}?reason=expired` : paths.login
}

export function homePathByRole(role: UserRole): string {
  return role === 'admin' ? paths.panel : paths.operation
}

export function productEditPath(id: number): string {
  return `/products/${id}/edit`
}

export function productDetailPath(id: number): string {
  return `/products/${id}`
}

export function batchDetailPath(id: number): string {
  return `/inventory/batches/${id}`
}

export function lossFromBatchPath(
  batchId: number,
  productId: number,
  productName: string,
): string {
  const params = new URLSearchParams({
    batch_id: String(batchId),
    product_id: String(productId),
    product_name: productName,
  })

  return `${paths.lossNew}?${params.toString()}`
}

export function batchAuditReportPath(id: number): string {
  return `/reports/batch-audit/${id}`
}

export function saleReceiptPath(id: number): string {
  return `/sales/${id}/receipt`
}

export function userEditPath(id: number): string {
  return `/users/${id}/edit`
}
