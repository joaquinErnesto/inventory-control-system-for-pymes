import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import {
  fetchExpiringSoonReport,
  fetchLowStockReport,
  fetchQuickCatalog,
  fetchRecentSales,
  fetchSalesPerformance,
  fetchTodayActivity,
  fetchTransactionSummary,
} from './dashboardService'

const API = import.meta.env.VITE_API_BASE_URL

const requests: URL[] = []

const pagination = {
  page: 1,
  page_size: 5,
  total_items: 0,
  total_pages: 0,
  has_next: false,
  has_previous: false,
}

const server = setupServer(
  mswHttp.get(`${API}/reports/low-stock`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({
      success: true,
      data: [
        {
          product_id: 1,
          product_name: 'Producto de prueba',
          current_stock: 1,
          min_threshold: 3,
          status: 'REORDER_NOW',
        },
      ],
    })
  }),
  mswHttp.get(`${API}/reports/expiring-soon`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: [] })
  }),
  mswHttp.get(`${API}/inventory-transactions/today/activity`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: [], pagination })
  }),
  mswHttp.get(`${API}/sales/`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: [], pagination })
  }),
  mswHttp.get(`${API}/reports/sales-performance`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({
      success: true,
      data: {
        start_date: '2026-12-07T00:00:00',
        end_date: '2026-12-07T23:59:59',
        customer_id: null,
        total_sales_count: 0,
        total_revenue: '0',
        average_sale: '0',
        sales_records: [],
      },
    })
  }),
  mswHttp.get(
    `${API}/inventory-transactions/summary/overview`,
    ({ request }) => {
      requests.push(new URL(request.url))

      return HttpResponse.json({
        success: true,
        data: {
          total_transactions: 18,
          incoming_transactions: 6,
          outgoing_transactions: 12,
          loss_transactions: 1,
          adjustment_transactions: 2,
        },
      })
    },
  ),
  mswHttp.get(`${API}/products/`, ({ request }) => {
    requests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: [], pagination })
  }),
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  requests.length = 0
})
afterAll(() => server.close())

describe('dashboardService', () => {
  it('FR-DASH-01: consulta stock bajo y devuelve el DTO del backend', async () => {
    const response = await fetchLowStockReport()

    expect(requests[0]?.pathname).toBe('/api/v1/reports/low-stock')
    expect(response.data[0]).toMatchObject({ product_id: 1, status: 'REORDER_NOW' })
  })

  it('FR-DASH-01: envía days=30 al reporte de próximos a vencer', async () => {
    await fetchExpiringSoonReport(30)

    expect(requests[0]?.searchParams.get('days')).toBe('30')
  })

  it('FR-DASH-01: envía paginación y orden a la actividad de hoy', async () => {
    await fetchTodayActivity({
      skip: 0,
      limit: 8,
      sort: 'performed_at',
      order: 'desc',
    })

    const url = requests[0]

    expect(url?.pathname).toBe('/api/v1/inventory-transactions/today/activity')
    expect(url?.searchParams.get('skip')).toBe('0')
    expect(url?.searchParams.get('limit')).toBe('8')
    expect(url?.searchParams.get('sort')).toBe('performed_at')
    expect(url?.searchParams.get('order')).toBe('desc')
  })

  it('FR-DASH-01: pide las últimas cinco ventas ordenadas por fecha', async () => {
    await fetchRecentSales({
      skip: 0,
      limit: 5,
      sort: 'sold_at',
      order: 'desc',
    })

    const url = requests[0]

    expect(url?.pathname).toBe('/api/v1/sales/')
    expect(url?.searchParams.get('limit')).toBe('5')
    expect(url?.searchParams.get('sort')).toBe('sold_at')
    expect(url?.searchParams.get('order')).toBe('desc')
  })

  it('FR-DASH-01: envía el rango de fechas sin zona horaria al KPI', async () => {
    await fetchSalesPerformance({
      start_date: '2026-12-07T00:00:00',
      end_date: '2026-12-07T23:59:59',
    })

    const url = requests[0]

    expect(url?.pathname).toBe('/api/v1/reports/sales-performance')
    expect(url?.searchParams.get('start_date')).toBe('2026-12-07T00:00:00')
    expect(url?.searchParams.get('end_date')).toBe('2026-12-07T23:59:59')
  })

  it('FR-DASH-02: consulta el resumen de transacciones del empleado', async () => {
    const response = await fetchTransactionSummary()

    expect(requests[0]?.pathname).toBe(
      '/api/v1/inventory-transactions/summary/overview',
    )
    expect(response.data.total_transactions).toBe(18)
  })

  it('FR-DASH-02: pide el catálogo rápido con ocho productos ordenados por nombre', async () => {
    await fetchQuickCatalog({ skip: 0, limit: 8, sort: 'name', order: 'asc' })

    const url = requests[0]

    expect(url?.pathname).toBe('/api/v1/products/')
    expect(url?.searchParams.get('skip')).toBe('0')
    expect(url?.searchParams.get('limit')).toBe('8')
    expect(url?.searchParams.get('sort')).toBe('name')
    expect(url?.searchParams.get('order')).toBe('asc')
  })
})
