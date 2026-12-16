import { formatMoney } from '../shared/lib/money'

const SPACE = String.raw`[\s\u00A0\u202F]+`

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * `Intl` separates the amount from the currency with a no-break space, and
 * Testing Library normalizes only the DOM side of `getByText`. Matching with a
 * regex keeps the assertion exact without depending on which space character
 * the runtime produced.
 */
export function moneyText(value: string): RegExp {
  const parts = formatMoney(value)
    .trim()
    .split(/[\s\u00A0\u202F]+/u)

  return new RegExp(`^${parts.map(escapeRegExp).join(SPACE)}$`)
}
