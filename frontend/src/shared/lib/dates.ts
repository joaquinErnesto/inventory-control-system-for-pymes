import {
  endOfDay,
  format,
  isValid,
  parse as parseDate,
  parseISO,
  startOfDay,
} from 'date-fns'
import { es } from 'date-fns/locale/es'

const DATE_INPUT_FORMAT = 'yyyy-MM-dd'
const DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm:ss"
const DISPLAY_DATE = 'd MMM yyyy'
const DISPLAY_DATE_TIME = 'd MMM yyyy, HH:mm'

function parse(value: string): Date | null {
  const date = parseISO(value)

  return isValid(date) ? date : null
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }

  const date = parse(value)

  return date ? format(date, DISPLAY_DATE, { locale: es }) : '—'
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—'
  }

  const date = parse(value)

  return date ? format(date, DISPLAY_DATE_TIME, { locale: es }) : '—'
}

export function todayRange(now: Date = new Date()): {
  start_date: string
  end_date: string
} {
  return {
    start_date: format(startOfDay(now), DATE_TIME_FORMAT),
    end_date: format(endOfDay(now), DATE_TIME_FORMAT),
  }
}

function dayBoundaryParam(
  value: string,
  boundary: (date: Date) => Date,
): string | null {
  if (!value) {
    return null
  }

  const date = parseDate(value, DATE_INPUT_FORMAT, new Date())

  return isValid(date)
    ? format(boundary(date), DATE_TIME_FORMAT)
    : null
}

/**
 * FR-MOV-02: date filters are sent as local wall-clock values, without `Z`
 * and without `toISOString()`, so the backend never shifts the day.
 */
export function startOfDayParam(value: string): string | null {
  return dayBoundaryParam(value, startOfDay)
}

export function endOfDayParam(value: string): string | null {
  return dayBoundaryParam(value, endOfDay)
}
