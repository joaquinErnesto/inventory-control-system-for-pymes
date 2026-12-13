import Decimal from 'decimal.js'

const CURRENCY = 'CUP'

const moneyFormatter = new Intl.NumberFormat('es', {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatMoney(value: string | null | undefined): string {
  if (value === null || value === undefined || value.trim().length === 0) {
    return '—'
  }

  try {
    const amount = new Decimal(value)

    // Intl only accepts a numeric primitive. The Decimal instance validates the
    // backend string first, so no arithmetic happens on the number.
    return moneyFormatter.format(amount.toNumber())
  } catch {
    return '—'
  }
}
