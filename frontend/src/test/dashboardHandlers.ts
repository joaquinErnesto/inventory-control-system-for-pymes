import { http as mswHttp, HttpResponse } from 'msw'

const API = import.meta.env.VITE_API_BASE_URL

const pagination = {
  page: 1,
  page_size: 5,
  total_items: 0,
  total_pages: 0,
  has_next: false,
  has_previous: false,
}

const emptyList = () =>
  HttpResponse.json({
    success: true,
    data: [],
    pagination,
  })

export const dashboardHandlers = [
  mswHttp.get(`${API}/reports/low-stock`, () =>
    HttpResponse.json({ success: true, data: [] }),
  ),
  mswHttp.get(`${API}/reports/expiring-soon`, () =>
    HttpResponse.json({ success: true, data: [] }),
  ),
  mswHttp.get(`${API}/inventory-transactions/today/activity`, emptyList),
  mswHttp.get(`${API}/inventory-transactions/summary/overview`, () =>
    HttpResponse.json({
      success: true,
      data: {
        total_transactions: 0,
        incoming_transactions: 0,
        outgoing_transactions: 0,
        loss_transactions: 0,
        adjustment_transactions: 0,
      },
    }),
  ),
  mswHttp.get(`${API}/products/`, emptyList),
  mswHttp.get(`${API}/sales/`, emptyList),
  mswHttp.get(`${API}/reports/sales-performance`, () =>
    HttpResponse.json({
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
    }),
  ),
]
