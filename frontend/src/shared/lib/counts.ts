export function formatCount(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—'
}

export function formatSignedCount(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—'
  }

  return value > 0 ? `+${value}` : String(value)
}

export function formatUnits(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? `${value} unidades`
    : '—'
}

export function formatDaysRemaining(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—'
  }

  return value === 0 ? 'Vence hoy' : `${value} días restantes`
}
