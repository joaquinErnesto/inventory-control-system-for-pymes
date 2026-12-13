import type { UserRole } from '../auth/types'

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  employee: 'Empleado',
}

export const TRANSACTION_TYPE_LABELS = {
  IN: 'Entrada',
  OUT: 'Salida',
  LOSS: 'Pérdida',
  ADJUSTMENT: 'Ajuste',
} as const

export const UNIT_LABELS = {
  Units: 'Unidades',
  Kilograms: 'Kilogramos',
  Liters: 'Litros',
  Boxes: 'Cajas',
  Pack: 'Paquete',
} as const

export const PAYMENT_METHOD_LABELS = {
  Cash: 'Efectivo',
  Card: 'Tarjeta',
  Transfer: 'Transferencia',
  Mixed: 'Mixto',
} as const

export const PAYMENT_STATUS_LABELS = {
  Paid: 'Pagado',
  Pending: 'Pendiente',
  Cancelled: 'Cancelado',
} as const

/**
 * `FR-LOSS-03`: the backend only accepts these four loss reasons. The value
 * sent to the API is never translated; the Spanish label is display-only.
 */
export const LOSS_REASON_LABELS = {
  Expired: 'Vencido',
  Damaged: 'Dañado',
  Theft: 'Robo',
  Other: 'Otro',
} as const

export type TransactionTypeValue = keyof typeof TRANSACTION_TYPE_LABELS
export type PaymentMethodValue = keyof typeof PAYMENT_METHOD_LABELS
export type PaymentStatusValue = keyof typeof PAYMENT_STATUS_LABELS
export type UnitOfMeasureValue = keyof typeof UNIT_LABELS
export type LossReasonValue = keyof typeof LOSS_REASON_LABELS
