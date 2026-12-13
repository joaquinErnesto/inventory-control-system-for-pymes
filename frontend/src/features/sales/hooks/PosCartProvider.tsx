import {
  useCallback,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import type {
  PosCartLine,
  PosProductOption,
  SellableBatchRow,
} from '../types'
import { PosCartContext } from './usePosCart'

/**
 * `FR-SALES-02`: the cart stores the batch's selling price exactly as the
 * backend sent it. Nothing in the cart writes to `unitPrice`.
 */
export function PosCartProvider({ children }: PropsWithChildren) {
  const [lines, setLines] = useState<PosCartLine[]>([])

  const addBatch = useCallback(
    (product: PosProductOption, batch: SellableBatchRow) => {
      setLines((current) => {
        const existing = current.find((line) => line.batchId === batch.id)

        if (!existing) {
          return [
            ...current,
            {
              batchId: batch.id,
              productId: product.id,
              productName: product.name,
              batchNumber: batch.batchNumber,
              unitPrice: batch.sellingPrice,
              availableQuantity: batch.availableQuantity,
              quantity: 1,
            },
          ]
        }

        if (existing.quantity >= existing.availableQuantity) {
          return current
        }

        return current.map((line) =>
          line.batchId === batch.id
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        )
      })
    },
    [],
  )

  const removeLine = useCallback((batchId: number) => {
    setLines((current) => current.filter((line) => line.batchId !== batchId))
  }, [])

  const increaseQuantity = useCallback((batchId: number) => {
    setLines((current) =>
      current.map((line) =>
        line.batchId === batchId && line.quantity < line.availableQuantity
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      ),
    )
  }, [])

  const decreaseQuantity = useCallback((batchId: number) => {
    setLines((current) =>
      current.map((line) =>
        line.batchId === batchId && line.quantity > 1
          ? { ...line, quantity: line.quantity - 1 }
          : line,
      ),
    )
  }, [])

  const clear = useCallback(() => {
    setLines([])
  }, [])

  const value = useMemo(
    () => ({
      lines,
      addBatch,
      removeLine,
      increaseQuantity,
      decreaseQuantity,
      clear,
    }),
    [lines, addBatch, removeLine, increaseQuantity, decreaseQuantity, clear],
  )

  return (
    <PosCartContext.Provider value={value}>
      {children}
    </PosCartContext.Provider>
  )
}
