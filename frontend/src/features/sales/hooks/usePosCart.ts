import { createContext, useContext } from 'react'
import type {
  PosCartLine,
  PosProductOption,
  SellableBatchRow,
} from '../types'

export type PosCartContextValue = {
  lines: readonly PosCartLine[]
  addBatch: (product: PosProductOption, batch: SellableBatchRow) => void
  removeLine: (batchId: number) => void
  increaseQuantity: (batchId: number) => void
  decreaseQuantity: (batchId: number) => void
  clear: () => void
}

export const PosCartContext = createContext<PosCartContextValue | null>(null)

export function usePosCart(): PosCartContextValue {
  const context = useContext(PosCartContext)

  if (context === null) {
    throw new Error('usePosCart must be used inside PosCartProvider')
  }

  return context
}
