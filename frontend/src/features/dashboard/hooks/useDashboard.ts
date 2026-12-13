import { useQuery } from '@tanstack/react-query'
import { queryKeys, type SortedListParams } from '../../../shared/api/queryKeys'
import { todayRange } from '../../../shared/lib/dates'
import {
  mapExpiringSoon,
  mapLowStock,
  mapQuickCatalog,
  mapRecentSales,
  mapSalesKpi,
  mapTodayActivity,
  mapTransactionSummary,
} from '../mappers'
import {
  fetchExpiringSoonReport,
  fetchLowStockReport,
  fetchQuickCatalog,
  fetchRecentSales,
  fetchSalesPerformance,
  fetchTodayActivity,
  fetchTransactionSummary,
} from '../services/dashboardService'

const EXPIRING_SOON_DAYS = 30

const TODAY_ACTIVITY_PARAMS: SortedListParams = {
  skip: 0,
  limit: 8,
  sort: 'performed_at',
  order: 'desc',
}

const RECENT_SALES_PARAMS: SortedListParams = {
  skip: 0,
  limit: 5,
  sort: 'sold_at',
  order: 'desc',
}

const QUICK_CATALOG_PARAMS: SortedListParams = {
  skip: 0,
  limit: 8,
  sort: 'name',
  order: 'asc',
}

export function useLowStockReport() {
  return useQuery({
    queryKey: queryKeys.reports.lowStock(),
    queryFn: fetchLowStockReport,
    select: mapLowStock,
  })
}

export function useExpiringSoonReport() {
  return useQuery({
    queryKey: queryKeys.reports.expiringSoon(EXPIRING_SOON_DAYS),
    queryFn: () => fetchExpiringSoonReport(EXPIRING_SOON_DAYS),
    select: mapExpiringSoon,
  })
}

export function useTodayActivity() {
  return useQuery({
    queryKey: queryKeys.movements.todayActivity(TODAY_ACTIVITY_PARAMS),
    queryFn: () => fetchTodayActivity(TODAY_ACTIVITY_PARAMS),
    select: mapTodayActivity,
  })
}

export function useRecentSales() {
  return useQuery({
    queryKey: queryKeys.sales.list(RECENT_SALES_PARAMS),
    queryFn: () => fetchRecentSales(RECENT_SALES_PARAMS),
    select: mapRecentSales,
  })
}

export function useSalesKpi() {
  const range = todayRange()

  return useQuery({
    queryKey: queryKeys.reports.salesPerformance(range),
    queryFn: () => fetchSalesPerformance(range),
    select: (response) => mapSalesKpi(response.data),
  })
}

export function useTransactionSummary() {
  return useQuery({
    queryKey: queryKeys.movements.summary(),
    queryFn: fetchTransactionSummary,
    select: mapTransactionSummary,
  })
}

export function useQuickCatalog() {
  return useQuery({
    queryKey: queryKeys.products.list(QUICK_CATALOG_PARAMS),
    queryFn: () => fetchQuickCatalog(QUICK_CATALOG_PARAMS),
    select: mapQuickCatalog,
  })
}
