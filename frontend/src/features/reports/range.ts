import { endOfDay, format, startOfDay, subDays } from 'date-fns'
import type { SalesPerformanceParams } from '../../shared/api/queryKeys'
import { endOfDayParam, startOfDayParam } from '../../shared/lib/dates'
import { PERFORMANCE_DEFAULT_DAYS } from './constants'

const DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm:ss"
const DATE_INPUT_FORMAT = 'yyyy-MM-dd'

export type PerformanceRange = {
  startInput: string
  endInput: string
  params: SalesPerformanceParams
}

/**
 * `FR-REP-04`: the default period is the last 30 days, both bounds included.
 * The form gets `yyyy-MM-dd` values while the API gets local wall-clock
 * timestamps without timezone (`FR-REP-04`, §5.2).
 */
export function defaultPerformanceRange(
  now: Date = new Date(),
): PerformanceRange {
  const start = subDays(now, PERFORMANCE_DEFAULT_DAYS - 1)

  return {
    startInput: format(start, DATE_INPUT_FORMAT),
    endInput: format(now, DATE_INPUT_FORMAT),
    params: {
      start_date: format(startOfDay(start), DATE_TIME_FORMAT),
      end_date: format(endOfDay(now), DATE_TIME_FORMAT),
    },
  }
}

/**
 * Converts the form values into the API parameters. Returns `null` when either
 * date is not a valid day, so an invalid range never reaches the backend.
 */
export function performanceParams(
  startDate: string,
  endDate: string,
): SalesPerformanceParams | null {
  const start = startOfDayParam(startDate)
  const end = endOfDayParam(endDate)

  if (!start || !end) {
    return null
  }

  return { start_date: start, end_date: end }
}
