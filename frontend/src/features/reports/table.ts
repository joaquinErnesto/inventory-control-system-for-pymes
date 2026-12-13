import type {
  DataTablePagination,
  DataTableSort,
} from '../../../shared/components/data-table/DataTable'

/**
 * Report endpoints are unpaginated on purpose: they return the complete
 * result. The shared `DataTable` is still used for its loading, empty and
 * error states, with a single page and no sorting. `totalPages` stays `1`
 * whenever there are rows so `FR-UI-02` keeps showing the real count.
 */
export const REPORT_SORT: DataTableSort = { field: '', order: 'asc' }

export function reportPagination(totalItems: number): DataTablePagination {
  return {
    page: 1,
    pageSize: Math.max(totalItems, 1),
    totalItems,
    totalPages: totalItems > 0 ? 1 : 0,
    hasNext: false,
    hasPrevious: false,
  }
}

export function noopSort(): void {}
