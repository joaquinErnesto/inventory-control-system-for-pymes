import { Outlet, type RouteObject } from 'react-router'
import { AppLayout } from '../layouts/AppLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { PosLayout } from '../layouts/PosLayout'
import { PrintLayout } from '../layouts/PrintLayout'
import { LoadingScreen } from '../shared/components/feedback/LoadingScreen'
import { paths } from '../shared/constants/navigation'
import { HomeRedirect } from './HomeRedirect'
import { RedirectIfAuthenticated } from './RedirectIfAuthenticated'
import { RequireAuth } from './RequireAuth'
import { RequirePermission } from './RequirePermission'
import { RootRoute } from './RootRoute'
import { RouteErrorBoundary } from './RouteErrorBoundary'

export const appRouteChildren: RouteObject[] = [
  {
    path: '/',
    element: <HomeRedirect />,
  },
  {
    element: <RedirectIfAuthenticated />,
    children: [
      {
        element: (
          <AuthLayout>
            <Outlet />
          </AuthLayout>
        ),
        children: [
          {
            path: paths.login,
            lazy: async () => {
              const { LoginPage } = await import('../features/auth/pages/LoginPage')

              return { Component: LoginPage }
            },
          },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            element: <RequirePermission permission="dashboard:admin" />,
            children: [
              {
                path: paths.panel,
                lazy: async () => {
                  const { AdminDashboardPage } = await import(
                    '../features/dashboard/pages/AdminDashboardPage'
                  )

                  return { Component: AdminDashboardPage }
                },
              },
            ],
          },
          {
            path: paths.operation,
            lazy: async () => {
              const { EmployeeDashboardPage } = await import(
                '../features/dashboard/pages/EmployeeDashboardPage'
              )

              return { Component: EmployeeDashboardPage }
            },
          },
          {
            path: paths.products,
            lazy: async () => {
              const { ProductsPage } = await import(
                '../features/products/pages/ProductsPage'
              )

              return { Component: ProductsPage }
            },
          },
          {
            path: paths.productDetail,
            lazy: async () => {
              const { ProductDetailPage } = await import(
                '../features/products/pages/ProductDetailPage'
              )

              return { Component: ProductDetailPage }
            },
          },
          {
            path: paths.batches,
            lazy: async () => {
              const { BatchesPage } = await import(
                '../features/inventory/pages/BatchesPage'
              )

              return { Component: BatchesPage }
            },
          },
          {
            path: paths.batchDetail,
            lazy: async () => {
              const { BatchDetailPage } = await import(
                '../features/inventory/pages/BatchDetailPage'
              )

              return { Component: BatchDetailPage }
            },
          },
          {
            // SPEC §6.16 lists the Batch_Audit screen as its own route; the
            // detail page already renders the admin audit trail (FR-INV-06/07),
            // so both URLs open the same screen instead of a stale copy.
            path: paths.batchAudit,
            lazy: async () => {
              const { BatchDetailPage } = await import(
                '../features/inventory/pages/BatchDetailPage'
              )

              return { Component: BatchDetailPage }
            },
          },
          {
            element: <RequirePermission permission="inventory:receive" />,
            children: [
              {
                path: paths.receive,
                lazy: async () => {
                  const { ReceiveInventoryPage } = await import(
                    '../features/inventory/pages/ReceiveInventoryPage'
                  )

                  return { Component: ReceiveInventoryPage }
                },
              },
            ],
          },
          {
            path: paths.movements,
            lazy: async () => {
              const { MovementsPage } = await import(
                '../features/transactions/pages/MovementsPage'
              )

              return { Component: MovementsPage }
            },
          },
          {
            path: paths.sales,
            lazy: async () => {
              const { SalesHistoryPage } = await import(
                '../features/sales/pages/SalesHistoryPage'
              )

              return { Component: SalesHistoryPage }
            },
          },
          {
            path: paths.losses,
            lazy: async () => {
              const { LossesPage } = await import(
                '../features/losses/pages/LossesPage'
              )

              return { Component: LossesPage }
            },
          },
          {
            path: paths.lossNew,
            lazy: async () => {
              const { RecordLossPage } = await import(
                '../features/losses/pages/RecordLossPage'
              )

              return { Component: RecordLossPage }
            },
          },
          {
            element: <RequirePermission permission="reports:read" />,
            children: [
              {
                path: paths.reports,
                lazy: async () => {
                  const { ReportsHubPage } = await import(
                    '../features/reports/pages/ReportsHubPage'
                  )

                  return { Component: ReportsHubPage }
                },
              },
              {
                path: paths.reportsLowStock,
                lazy: async () => {
                  const { LowStockReportPage } = await import(
                    '../features/reports/pages/LowStockReportPage'
                  )

                  return { Component: LowStockReportPage }
                },
              },
              {
                path: paths.reportsExpiring,
                lazy: async () => {
                  const { ExpiringReportPage } = await import(
                    '../features/reports/pages/ExpiringReportPage'
                  )

                  return { Component: ExpiringReportPage }
                },
              },
              {
                path: paths.reportsPerformance,
                lazy: async () => {
                  const { SalesPerformanceReportPage } = await import(
                    '../features/reports/pages/SalesPerformanceReportPage'
                  )

                  return { Component: SalesPerformanceReportPage }
                },
              },
              {
                path: paths.reportsBatchAudit,
                lazy: async () => {
                  const { BatchAuditPickerPage } = await import(
                    '../features/reports/pages/BatchAuditPickerPage'
                  )

                  return { Component: BatchAuditPickerPage }
                },
              },
              {
                path: paths.reportsBatchAuditDetail,
                lazy: async () => {
                  const { BatchAuditReportPage } = await import(
                    '../features/reports/pages/BatchAuditReportPage'
                  )

                  return { Component: BatchAuditReportPage }
                },
              },
            ],
          },
          {
            path: paths.categories,
            lazy: async () => {
              const { CategoriesPage } = await import(
                '../features/categories/pages/CategoriesPage'
              )

              return { Component: CategoriesPage }
            },
          },
          {
            path: paths.suppliers,
            lazy: async () => {
              const { SuppliersPage } = await import(
                '../features/suppliers/pages/SuppliersPage'
              )

              return { Component: SuppliersPage }
            },
          },
          {
            path: paths.customers,
            lazy: async () => {
              const { CustomersPage } = await import(
                '../features/customers/pages/CustomersPage'
              )

              return { Component: CustomersPage }
            },
          },
          {
            element: <RequirePermission permission="catalogs:write" />,
            children: [
              {
                path: paths.productNew,
                lazy: async () => {
                  const { ProductFormPage } = await import(
                    '../features/products/pages/ProductFormPage'
                  )

                  return { Component: ProductFormPage }
                },
              },
              {
                path: paths.productEdit,
                lazy: async () => {
                  const { ProductFormPage } = await import(
                    '../features/products/pages/ProductFormPage'
                  )

                  return { Component: ProductFormPage }
                },
              },
            ],
          },
          {
            path: paths.profile,
            lazy: async () => {
              const { ProfilePage } = await import(
                '../features/profile/pages/ProfilePage'
              )

              return { Component: ProfilePage }
            },
          },
          {
            element: <RequirePermission permission="users:read" />,
            children: [
              {
                path: paths.users,
                lazy: async () => {
                  const { UsersPage } = await import(
                    '../features/users/pages/UsersPage'
                  )

                  return { Component: UsersPage }
                },
              },
              {
                path: paths.usersNew,
                lazy: async () => {
                  const { UserFormPage } = await import(
                    '../features/users/pages/UserFormPage'
                  )

                  return { Component: UserFormPage }
                },
              },
              {
                path: paths.userEdit,
                lazy: async () => {
                  const { UserFormPage } = await import(
                    '../features/users/pages/UserFormPage'
                  )

                  return { Component: UserFormPage }
                },
              },
            ],
          },
        ],
      },
      {
        element: <PosLayout />,
        children: [
          {
            path: paths.pos,
            lazy: async () => {
              const { PosPage } = await import(
                '../features/sales/pages/PosPage'
              )

              return { Component: PosPage }
            },
          },
        ],
      },
      {
        element: <PrintLayout />,
        children: [
          {
            path: paths.receipt,
            lazy: async () => {
              const { SaleReceiptPage } = await import(
                '../features/sales/pages/SaleReceiptPage'
              )

              return { Component: SaleReceiptPage }
            },
          },
        ],
      },
    ],
  },
  {
    path: '*',
    lazy: async () => {
      const { NotFoundPage } = await import('./NotFoundPage')

      return { Component: NotFoundPage }
    },
  },
]

export const appRoutes: RouteObject[] = [
  {
    element: <RootRoute />,
    errorElement: <RouteErrorBoundary />,
    HydrateFallback: LoadingScreen,
    children: appRouteChildren,
  },
]
